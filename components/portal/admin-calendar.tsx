
import type { ReactNode } from "react";
import { Temporal } from "@js-temporal/polyfill";
import { and, asc, eq, gt, inArray, lt } from "drizzle-orm";
import Link from "next/link";
import { bookingConfig } from "@/lib/booking/config";
import { allUsZipsEnabled, nationwideWindowZip } from "@/lib/booking/coverage";
import { pickupAndDeliveryService } from "@/lib/booking/fulfillment";
import { staffCapacityEnabled } from "@/lib/booking/staffing";
import { getDb } from "@/lib/db";
import { shifts } from "@/lib/db/operations";
import { appointmentWindows, catalog, serviceAreas, users } from "@/lib/db/schema";
import { OperationForm } from "./form";
import { DateFields, Input, Select, Toggle, rangeLabel } from "./shared";

type ScheduleModule = "schedule" | "windows";
type Query = { month?: string; contractor?: string };
type CalendarEvent = { id: string; startsAt: Date; endsAt: Date; title: string; detail: ReactNode };
const control = "rounded-lg border border-edge bg-white px-3 py-2 text-sm font-medium hover:bg-cream";

export async function AdminSchedule({ module, query }: { module: ScheduleModule; query: Query }) {
  const isShifts = module === "schedule";
  const zone = bookingConfig()?.timeZone ?? "UTC";
  const today = Temporal.Now.plainDateISO(zone);
  const month = query.month && /^20\d{2}-(0[1-9]|1[0-2])$/.test(query.month)
    ? Temporal.PlainDate.from(query.month + "-01") : today.with({ day: 1 });
  const first = month.subtract({ days: month.dayOfWeek % 7 });
  const nextMonth = month.add({ months: 1 });
  const last = nextMonth.add({ days: (7 - nextMonth.dayOfWeek % 7) % 7 });
  const instant = (day: Temporal.PlainDate) => new Date(day.toZonedDateTime(zone).epochMilliseconds);
  const from = instant(first);
  const to = instant(last);
  const monthValue = (day: Temporal.PlainDate) => day.toString().slice(0, 7);
  const db = getDb();
  const staff = await db.select({ id: users.id, email: users.email, active: users.active })
    .from(users).where(eq(users.role, "employee")).orderBy(asc(users.email));
  const contractor = staff.find((person) => person.id === query.contractor);
  const schedules = isShifts || contractor ? await db.select({ shift: shifts, email: users.email })
    .from(shifts).innerJoin(users, eq(users.id, shifts.employeeId)).where(and(
      lt(shifts.startsAt, to), gt(shifts.endsAt, from),
      contractor ? eq(shifts.employeeId, contractor.id) : undefined,
    )).orderBy(asc(shifts.startsAt), asc(users.email)) : [];
  const services = isShifts ? [] : await db.select({ id: catalog.id, active: catalog.active })
    .from(catalog).where(and(eq(catalog.kind, "service"),
      pickupAndDeliveryService)).orderBy(asc(catalog.sortOrder), asc(catalog.name), asc(catalog.id));
  const primaryService = services.find((service) => service.active);
  const nationwide = allUsZipsEnabled();
  const staffed = staffCapacityEnabled();
  const [windows, areas] = isShifts ? [[], []] : await Promise.all([
    services.length ? db.select().from(appointmentWindows).where(and(
      inArray(appointmentWindows.serviceId, services.map(({ id }) => id)),
      lt(appointmentWindows.startsAt, to), gt(appointmentWindows.endsAt, from),
    )).orderBy(asc(appointmentWindows.startsAt)) : [],
    db.select({ zip: serviceAreas.zip }).from(serviceAreas).where(eq(serviceAreas.active, true)).orderBy(asc(serviceAreas.zip)),
  ]);
  const activeAreas = areas.filter(({ zip }) => zip !== nationwideWindowZip);
  const now = new Date();
  const events: CalendarEvent[] = isShifts ? schedules.map(({ shift, email }) => ({
    ...shift, title: email,
    detail: shift.startsAt > now ? <OperationForm operation="remove-shift" label="Remove shift">
      <input type="hidden" name="id" value={shift.id} />
    </OperationForm> : null,
  })) : windows.filter((window) => !contractor || (contractor.active && schedules.some(({ shift }) =>
    shift.startsAt <= window.startsAt && shift.endsAt >= window.endsAt))).map((window) => ({
    ...window, title: (window.zip === nationwideWindowZip ? "Nationwide" : window.zip) + (window.active ? "" : " · Closed"),
    detail: <OperationForm operation="window-settings" label="Save window">
      <input type="hidden" name="id" value={window.id} />
      {staffed ? <input type="hidden" name="capacity" value={window.capacity} /> :
        <Input type="number" min={1} name="capacity" label="Capacity" defaultValue={window.capacity} required />}
      <Toggle label="Accept bookings" checked={window.active} />
    </OperationForm>,
  }));
  const href = (day: Temporal.PlainDate) => "/admin?" + new URLSearchParams({
    module, month: monthValue(day), ...(contractor ? { contractor: contractor.id } : {}),
  }).toString();
  const shortTime = new Intl.DateTimeFormat("en-US", { timeZone: zone, hour: "numeric", minute: "2-digit" });
  const shownDays = Array.from({ length: first.until(last).days }, (_, index) => first.add({ days: index }));
  return <div className="grid gap-4">
    <details className="rounded-xl border border-edge bg-white p-4">
      <summary className="cursor-pointer font-medium">{isShifts ? "Schedule a shift" : "Publish a Pickup & Delivery window"}</summary>
      <div className="mt-4">
        {isShifts ? staff.some(({ active }) => active) ? <OperationForm operation="shift" label="Add shift">
          <Select name="employeeId" label="Contractor" defaultValue={contractor?.active ? contractor.id : undefined} required>
            {staff.filter(({ active }) => active).map(({ id, email }) => <option key={id} value={id}>{email}</option>)}
          </Select><DateFields />
        </OperationForm> : <p className="text-sm text-muted">Add an active contractor before scheduling a shift.</p>
        : primaryService && (nationwide || activeAreas.length > 0) ? <OperationForm operation="window" label="Publish window">
          <input type="hidden" name="serviceId" value={primaryService.id} />
          <div className="grid gap-3 sm:grid-cols-2">
            <Select name="zip" label="ZIP coverage" required>
              {nationwide && <option value={nationwideWindowZip}>All US ZIP codes</option>}
              {activeAreas.map(({ zip }) => <option key={zip}>{zip}</option>)}
            </Select>
            {staffed ? <input type="hidden" name="capacity" value="1" /> : <Input type="number" min={1} name="capacity" label="Capacity" required />}
          </div><DateFields />
        </OperationForm> : <p className="text-sm text-muted">An active Pickup &amp; Delivery service and ZIP coverage are required to publish a window.</p>}
      </div>
    </details>
    <section aria-labelledby="admin-calendar-month" className="min-w-0 rounded-xl border border-edge bg-white p-3 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="admin-calendar-month" className="text-xl font-semibold">{month.toLocaleString("en-US", { month: "long", year: "numeric" })}</h2>
          <p className="mt-1 text-sm text-muted">{zone}{!isShifts && staffed && " · Capacity follows contractor availability and existing bookings"}</p>
        </div>
        <nav aria-label="Calendar month" className="flex flex-wrap items-center gap-1">
          {month.year > 2000 || month.month > 1 ? <Link prefetch={false} href={href(month.subtract({ months: 1 }))} className={control}>Previous</Link> : null}
          <Link prefetch={false} href={href(today)} className={control}>Today</Link>
          {month.year < 2099 || month.month < 12 ? <Link prefetch={false} href={href(nextMonth)} className={control}>Next</Link> : null}
        </nav>
      </div>
      <form key={monthValue(month) + (contractor?.id ?? "")} action="/admin" className="my-4 flex flex-wrap items-end gap-2">
        <input type="hidden" name="module" value={module} />
        <Input label="Month" type="month" name="month" defaultValue={monthValue(month)} min="2000-01" max="2099-12" required />
        <Select label="Filter by contractor" name="contractor" defaultValue={contractor?.id ?? ""}>
          <option value="">All contractors</option>
          {staff.map(({ id, email, active }) => <option key={id} value={id}>{email}{!active && " (inactive)"}</option>)}
        </Select>
        <button type="submit" className={control}>Apply filters</button>
      </form>
      {contractor && !isShifts && <p className="mb-3 text-sm text-muted">Showing windows fully covered by {contractor.email}’s shifts. Existing assignments may affect availability.</p>}
      {!events.length && <p className="mb-3 text-sm text-muted">{isShifts ? "No shifts in this calendar view." : "No Pickup & Delivery windows in this calendar view."}</p>}
      <div className="overflow-x-auto rounded-lg border border-edge">
        <table className="w-full min-w-[45rem] table-fixed border-collapse text-left">
          <thead className="bg-cream"><tr>{["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) =>
            <th key={day} scope="col" className="px-2 py-2 text-xs font-semibold text-muted">{day}</th>)}</tr></thead>
          <tbody>{Array.from({ length: shownDays.length / 7 }, (_, week) => <tr key={week}>
            {shownDays.slice(week * 7, week * 7 + 7).map((day) => {
              const dayStart = instant(day);
              const dayEnd = instant(day.add({ days: 1 }));
              const scheduled = events.filter((event) => event.startsAt < dayEnd && event.endsAt > dayStart);
              return <td key={day.toString()} className={"h-24 border border-edge p-1.5 align-top " + (day.month === month.month ? "" : "bg-cream/60")}>
                <time dateTime={day.toString()} aria-current={day.equals(today) ? "date" : undefined}
                  className={"inline-flex size-7 items-center justify-center rounded-full text-xs font-semibold " +
                    (day.equals(today) ? "bg-ink text-white" : "text-muted")}>{day.day}</time>
                <div className="mt-1 grid gap-1">{scheduled.map((event) => <details key={event.id} className="rounded-md border border-edge bg-cream text-xs">
                  <summary className="cursor-pointer px-1.5 py-1.5">
                    <span className="font-semibold">{event.startsAt < dayStart ? "Continues" : shortTime.format(event.startsAt)}</span>
                    <span className="block break-all">{event.title}</span>
                  </summary>
                  <div className="border-t border-edge bg-white p-1.5">
                    <p className="mb-1">{rangeLabel(event.startsAt, event.endsAt)}</p>
                    {event.detail}
                  </div>
                </details>)}</div>
              </td>;
            })}
          </tr>)}</tbody>
        </table>
      </div>
    </section>
  </div>;
}
