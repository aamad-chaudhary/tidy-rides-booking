import { createHash } from "node:crypto";
import { and, asc, count, eq, gt, inArray, ne, sql } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { appointmentWindows, bookings, catalog, serviceAreas, type BookingLine } from "@/lib/db/schema";
import { bookingConfig } from "./config";

const uuid = z.uuid();
export const coverageQuery = z.object({ zip: z.string().regex(/^\d{5}$/), serviceId: uuid });
export const bookingInput = coverageQuery.extend({
  requestId: uuid,
  windowId: uuid,
  frequencyId: uuid,
  items: z.array(z.object({ id: uuid, quantity: z.number().int().positive() })).min(1).max(100),
  extras: z.array(uuid).max(100),
  expectedTotal: z.number().int().min(0).max(2147483647),
  name: z.string().trim().min(1).max(160),
  email: z.email().max(254).transform((email) => email.toLowerCase()),
  phone: z.string().trim().min(7).max(32),
  address: z.string().trim().min(1).max(500),
  notes: z.string().trim().max(2000),
  smsConsent: z.boolean(),
  termsAccepted: z.literal(true),
  termsUrl: z.url(),
});

export class BookingError extends Error {
  constructor(message: string, readonly status: number) { super(message); }
}

export function listCatalog() {
  return getDb().select().from(catalog).where(eq(catalog.active, true))
    .orderBy(asc(catalog.sortOrder), asc(catalog.name));
}

export async function listWindows({ zip, serviceId }: z.infer<typeof coverageQuery>) {
  const db = getDb();
  const [area] = await db.select().from(serviceAreas).where(and(eq(serviceAreas.zip, zip), eq(serviceAreas.active, true)));
  if (!area) return { covered: false, windows: [] };
  const windows = await db.select({
    id: appointmentWindows.id, startsAt: appointmentWindows.startsAt, endsAt: appointmentWindows.endsAt,
  }).from(appointmentWindows)
    .innerJoin(catalog, eq(catalog.id, appointmentWindows.serviceId))
    .where(and(
      eq(appointmentWindows.zip, zip), eq(appointmentWindows.serviceId, serviceId),
      eq(appointmentWindows.active, true), eq(catalog.active, true), eq(catalog.kind, "service"),
      gt(appointmentWindows.startsAt, new Date()),
      sql`${appointmentWindows.capacity} > (
        select count(*) from ${bookings}
        where ${bookings.windowId} = ${appointmentWindows.id} and ${bookings.status} <> 'cancelled'
      )`,
    )).orderBy(asc(appointmentWindows.startsAt)).limit(100);
  return { covered: true, windows };
}

export async function reserve(input: z.infer<typeof bookingInput>) {
  const config = bookingConfig();
  if (!config || process.env.BOOKING_ALLOW_CASH !== "true") throw new BookingError("Booking is currently unavailable.", 503);
  const requestHash = createHash("sha256").update(JSON.stringify(input)).digest("hex");

  return getDb().transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${input.requestId}, 0))`);
    const [prior] = await tx.select({ id: bookings.id, hash: bookings.requestHash }).from(bookings)
      .where(eq(bookings.requestId, input.requestId));
    if (prior) {
      if (prior.hash !== requestHash) throw new BookingError("Refresh the form before submitting another booking.", 409);
      return { id: prior.id };
    }
    if (config.termsUrl !== input.termsUrl) throw new BookingError("The terms have changed. Reload the form to review them.", 409);

    const [window] = await tx.select().from(appointmentWindows).where(and(
      eq(appointmentWindows.id, input.windowId), eq(appointmentWindows.zip, input.zip),
      eq(appointmentWindows.serviceId, input.serviceId), eq(appointmentWindows.active, true),
    )).for("update");
    if (!window || window.startsAt <= new Date()) throw new BookingError("Choose another appointment window.", 409);

    const [area] = await tx.select().from(serviceAreas).where(and(
      eq(serviceAreas.zip, input.zip), eq(serviceAreas.active, true),
    )).for("share");
    if (!area) throw new BookingError("This ZIP is outside the service area.", 422);

    const [{ occupied }] = await tx.select({ occupied: count() }).from(bookings)
      .where(and(eq(bookings.windowId, window.id), ne(bookings.status, "cancelled")));
    if (occupied >= window.capacity) throw new BookingError("That window is full. Check availability again.", 409);

    const requested = [
      { id: input.serviceId, kind: "service", quantity: 1 },
      { id: input.frequencyId, kind: "frequency", quantity: 1 },
      ...input.items.map((item) => ({ ...item, kind: "item" })),
      ...input.extras.map((id) => ({ id, kind: "extra", quantity: 1 })),
    ];
    const ids = requested.map(({ id }) => id);
    if (new Set(ids).size !== ids.length) throw new BookingError("A catalog entry was selected twice.", 422);
    const rows = await tx.select().from(catalog).where(and(eq(catalog.active, true), inArray(catalog.id, ids)))
      .orderBy(asc(catalog.id)).for("share");
    const catalogById = new Map(rows.map((row) => [row.id, row]));
    const lines = requested.map(({ id, kind, quantity }): BookingLine => {
      const row = catalogById.get(id);
      if (!row || row.kind !== kind || quantity > row.maxQuantity) {
        throw new BookingError("A selection is unavailable. Reload the form to check the catalog.", 422);
      }
      return { id, name: row.name, quantity, unitPrice: row.price };
    });
    const total = lines.reduce((sum, line) => sum + line.quantity * line.unitPrice, 0);
    if (total !== input.expectedTotal) throw new BookingError("The price changed. Reload the form to review it.", 409);

    const [created] = await tx.insert(bookings).values({
      requestId: input.requestId, requestHash, windowId: window.id,
      name: input.name, email: input.email, phone: input.phone, address: input.address, notes: input.notes,
      currency: config.currency, termsUrl: input.termsUrl, total, lines, smsConsent: input.smsConsent,
    }).returning({ id: bookings.id });
    return created;
  });
}
