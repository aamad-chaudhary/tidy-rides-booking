import { sql } from "drizzle-orm";
import { boolean, char, check, index, integer, jsonb, pgEnum, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

export const catalogKind = pgEnum("catalog_kind", ["service", "frequency", "item", "extra"]);
export const role = pgEnum("role", ["admin", "employee", "customer"]);
export const bookingStatus = pgEnum("booking_status", ["confirmed", "in_progress", "completed", "cancelled"]);

export const users = pgTable("users", {
  id: uuid().defaultRandom().primaryKey(),
  email: text().notNull().unique(),
  role: role().notNull().default("customer"),
  emailVerifiedAt: timestamp("email_verified_at", { withTimezone: true }),
});

export const catalog = pgTable("catalog", {
  id: uuid().defaultRandom().primaryKey(),
  kind: catalogKind().notNull(),
  name: text().notNull(),
  price: integer().notNull(),
  maxQuantity: integer("max_quantity").notNull().default(1),
  active: boolean().notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
}, (table) => [
  check("catalog_price_nonnegative", sql`${table.price} >= 0`),
  check("catalog_quantity_positive", sql`${table.maxQuantity} > 0`),
]);

export const serviceAreas = pgTable("service_areas", {
  zip: char({ length: 5 }).primaryKey(),
  active: boolean().notNull().default(true),
}, (table) => [check("service_area_zip_format", sql`${table.zip} ~ '^[0-9]{5}$'`)]);

export const appointmentWindows = pgTable("appointment_windows", {
  id: uuid().defaultRandom().primaryKey(),
  zip: char({ length: 5 }).notNull().references(() => serviceAreas.zip),
  serviceId: uuid("service_id").notNull().references(() => catalog.id),
  startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
  endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
  capacity: integer().notNull(),
  active: boolean().notNull().default(true),
}, (table) => [
  index("window_availability").on(table.zip, table.serviceId, table.startsAt),
  check("window_capacity_positive", sql`${table.capacity} > 0`),
  check("window_chronological", sql`${table.endsAt} > ${table.startsAt}`),
]);

export type BookingLine = { id: string; name: string; quantity: number; unitPrice: number };

export const bookings = pgTable("bookings", {
  id: uuid().defaultRandom().primaryKey(),
  requestId: uuid("request_id").notNull().unique(),
  requestHash: text("request_hash").notNull(),
  windowId: uuid("window_id").notNull().references(() => appointmentWindows.id),
  customerId: uuid("customer_id").references(() => users.id),
  employeeId: uuid("employee_id").references(() => users.id),
  name: text().notNull(),
  email: text().notNull(),
  phone: text().notNull(),
  address: text().notNull(),
  notes: text().notNull(),
  lines: jsonb().$type<BookingLine[]>().notNull(),
  currency: char({ length: 3 }).notNull(),
  total: integer().notNull(),
  termsUrl: text("terms_url").notNull(),
  smsConsent: boolean("sms_consent").notNull(),
  status: bookingStatus().notNull().default("confirmed"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index("booking_window_status").on(table.windowId, table.status),
  index("booking_customer").on(table.customerId),
  index("booking_employee").on(table.employeeId),
  check("booking_total_nonnegative", sql`${table.total} >= 0`),
]);
