import { staffCapacityEnabled } from "@/lib/booking/staffing";
import { asc, eq, gt } from "drizzle-orm";
import { redirect } from "next/navigation";
import { adminPasswordEnabled } from "@/lib/auth/admin-password";
import { allUsZipsEnabled, nationwideWindowZip } from "@/lib/booking/coverage";
import { currentUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { changes, shifts } from "@/lib/db/operations";
import { appointmentWindows, bookings, catalog, catalogItemExtras, serviceAreas, users } from "@/lib/db/schema";
import { portalBookings } from "@/lib/portal/operations";
import { BookingCard, ProgressForm } from "@/components/portal/booking";
import { OperationForm } from "@/components/portal/form";
import { DateFields, Input, Panel, Pagination, Portal, Select, Toggle, pageNumber, rangeLabel } from "@/components/portal/shared";

const nav = [
  { href: "#jobs", label: "Bookings" },
  { href: "#requests", label: "Change requests" },
  { href: "#schedule", label: "Staff and shifts" },
  { href: "#windows", label: "Appointment windows" },
  { href: "#coverage", label: "ZIP coverage" },
  { href: "#catalog", label: "Catalog" },
];

function CatalogEditor({ entry }: { entry?: typeof catalog.$inferSelect }) {
  return <OperationForm operation="catalog" label={entry ? "Save entry" : "Add entry"}>
    {entry && <><input type="hidden" name="id" value={entry.id} /><input type="hidden" name="kind" value={entry.kind} /></>}
    {!entry && <Select label="Type" name="kind">
      <option value="service">Service option</option><option value="frequency">Frequency</option>
      <option value="item">Item</option><option value="extra">Extra</option>
    </Select>}
    <Input label="Name" name="name" defaultValue={entry?.name} required maxLength={120} />
    <div className="grid gap-3 sm:grid-cols-3">
      <Input label="Price in minor units" type="number" name="price" min={0} defaultValue={entry?.price ?? 0} required />
      <Input label="Maximum quantity" type="number" name="maxQuantity" min={1} defaultValue={entry?.maxQuantity ?? 1} required />
      <Input label="Display order" type="number" name="sortOrder" min={0} defaultValue={entry?.sortOrder ?? 0} required />
    </div>
    {(!entry || entry.kind === "frequency") ? <Input label="Repeat reminder interval in months (0 for none)" type="number" name="repeatMonths" min={0} max={120} defaultValue={entry?.repeatMonths ?? 0} required /> : <input type="hidden" name="repeatMonths" value="0" />}
    <Toggle label="Visible in booking" checked={entry?.active ?? true} />
  </OperationForm>;
}

export default async function Page({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const user = await currentUser();
  if (!user) redirect(adminPasswordEnabled() ? "/admin/login" : "/sign-in");
  if (user.role !== "admin") redirect("/" + user.role);
  const page = pageNumber((await searchParams).page);
  const db = getDb();
  const [entries, areas, windows, staff, schedule, jobs, pending, itemExtras] = await Promise.all([
    db.select().from(catalog).orderBy(asc(catalog.kind), asc(catalog.sortOrder), asc(catalog.name)),
    db.select().from(serviceAreas).orderBy(asc(serviceAreas.zip)),
    db.select({ window: appointmentWindows, name: catalog.name }).from(appointmentWindows)
      .innerJoin(catalog, eq(appointmentWindows.serviceId, catalog.id)).where(gt(appointmentWindows.endsAt, new Date()))
      .orderBy(asc(appointmentWindows.startsAt)).limit(100),
    db.select().from(users).where(eq(users.role, "employee")).orderBy(asc(users.email)),
    db.select({ shift: shifts, email: users.email }).from(shifts).innerJoin(users, eq(shifts.employeeId, users.id))
      .where(gt(shifts.endsAt, new Date())).orderBy(asc(shifts.startsAt)).limit(100),
    portalBookings(user, 21, (page - 1) * 20),
    db.select({ change: changes, booking: bookings }).from(changes).innerJoin(bookings, eq(changes.bookingId, bookings.id))
      .where(eq(changes.status, "pending")).orderBy(asc(changes.createdAt)).limit(50),
    db.select().from(catalogItemExtras),
  ]);
  const extras = entries.filter((entry) => entry.kind === "extra");
  const activeServices = entries.filter((entry) => entry.active && entry.kind === "service");
  const nationwide = allUsZipsEnabled();
  const staffed = staffCapacityEnabled();
  const listedAreas = areas.filter((area) => area.zip !== nationwideWindowZip);
  const activeAreas = listedAreas.filter((area) => area.active);
  const employeeOptions = staff.filter((employee) => employee.active).map((employee) => <option key={employee.id} value={employee.id}>{employee.email}</option>);

  return <Portal title="Admin portal" email={user.email} links={nav}>
    <Panel id="jobs" title="Bookings">
      {!jobs.length && <p className="text-muted">No bookings on this page.</p>}
      {jobs.slice(0, 20).map(({ booking, window }) => <BookingCard key={booking.id} booking={booking} window={window} showContact showPayment>
        {booking.status === "confirmed" && window.endsAt > new Date() && <OperationForm operation="assign" label="Save assignment">
          <input type="hidden" name="bookingId" value={booking.id} />
          <Select name="employeeId" label="Assigned employee" defaultValue={booking.employeeId ?? ""}>
            {(!staffed || !booking.employeeId) && <option value="" disabled={staffed}>Unassigned</option>}{employeeOptions}
          </Select>
        </OperationForm>}
        {booking.status === "confirmed" && <details className="rounded-lg border border-edge p-3">
          <summary className="cursor-pointer text-sm font-medium">Cancel booking</summary>
          <OperationForm operation="cancel" label="Cancel booking" className="mt-3">
            <input type="hidden" name="bookingId" value={booking.id} />
            <Input name="reason" label="Reason shared with customer" maxLength={500} required />
          </OperationForm>
        </details>}
        <div className="flex flex-wrap gap-3">
          <ProgressForm id={booking.id} status={booking.status} />
          {booking.paymentMethod === "cash" && booking.paymentStatus === "due" && booking.status !== "cancelled" &&
            <OperationForm operation="cash-received" label="Record cash received">
              <input type="hidden" name="bookingId" value={booking.id} />
            </OperationForm>}
          {booking.status === "cancelled" && booking.paymentMethod === "card" && ["paid", "partially_refunded"].includes(booking.paymentStatus) &&
            <OperationForm operation="refund" label="Refund remaining card payment">
              <input type="hidden" name="bookingId" value={booking.id} />
            </OperationForm>}
        </div>
      </BookingCard>)}
      <Pagination page={page} next={jobs.length > 20} />
    </Panel>
    <Panel id="requests" title="Change requests">
      {!pending.length && <p className="text-muted">No pending requests.</p>}
      {pending.map(({ change, booking }) => {
        const target = windows.find(({ window }) => window.id === change.windowId)?.window;
        return <article key={change.id} className="grid gap-2 border-t border-edge py-4 first:border-t-0">
          <h3 className="font-semibold">{booking.name} · {change.windowId ? "Reschedule" : "Cancellation"}</h3>
          <p className="text-sm">{change.reason}</p>
          {target && <p className="text-sm">Requested {rangeLabel(target.startsAt, target.endsAt)}</p>}
          <p className="text-sm text-muted">Reference {booking.id}</p>
          {!change.windowId && booking.paymentStatus === "paid" && <p className="text-sm">Review any applicable refund after cancellation.</p>}
          <OperationForm operation="decision" label="Save decision">
            <input type="hidden" name="id" value={change.id} />
            <Select name="decision" label="Decision" defaultValue="" required>
              <option value="" disabled>Choose a decision</option><option value="approved">Approve</option><option value="declined">Decline</option>
            </Select>
          </OperationForm>
        </article>;
      })}
    </Panel>
    <Panel id="schedule" title="Staff and shifts">
      <div className="grid gap-7 md:grid-cols-2">
        <div>
          <h3 className="mb-3 font-semibold">Add employee</h3>
          <OperationForm operation="employee" label="Add employee">
            <Input name="email" label="Employee email" type="email" required />
          </OperationForm>
          <div className="mt-4 grid gap-2">
            {staff.map((employee) => <details key={employee.id} className="rounded-lg border border-edge p-3">
              <summary className="cursor-pointer break-all text-sm font-medium">
                {employee.email} · {employee.active ? "Active" : "Inactive"}
              </summary>
              <OperationForm operation="employee-password" label={employee.passwordHash ? "Reset password" : "Set password"} className="mt-3">
                <input type="hidden" name="employeeId" value={employee.id} />
                <Input name="password" label="New password (at least 14 characters)" type="password"
                  autoComplete="new-password" required minLength={14} maxLength={256} />
              </OperationForm>
              <OperationForm operation="employee-state" label={employee.active ? "Deactivate contractor" : "Reactivate contractor"} className="mt-4">
                <input type="hidden" name="employeeId" value={employee.id} />
                {!employee.active && <input type="hidden" name="active" value="true" />}
              </OperationForm>
            </details>)}
          </div>
        </div>
        <div>
          <h3 className="mb-3 font-semibold">Schedule a shift</h3>
          {employeeOptions.length ? <OperationForm operation="shift" label="Add shift">
            <Select name="employeeId" label="Employee" required>{employeeOptions}</Select><DateFields />
          </OperationForm> : <p className="text-muted">Add an employee before scheduling shifts.</p>}
        </div>
      </div>
      <h3 className="mt-6 mb-2 font-semibold">Upcoming shifts</h3>
      {!schedule.length && <p className="text-muted">No upcoming shifts.</p>}
      {schedule.map(({ shift, email }) => <article key={shift.id} className="grid gap-2 border-t border-edge py-3 text-sm">
        <p>{email} · {rangeLabel(shift.startsAt, shift.endsAt)}</p>
        {shift.startsAt > new Date() && <OperationForm operation="remove-shift" label="Remove shift">
          <input type="hidden" name="id" value={shift.id} />
        </OperationForm>}
      </article>)}
    </Panel>
    <Panel id="windows" title="Appointment windows">
      {staffed && <p className="mb-3 text-sm text-muted">Capacity follows contractor shifts and existing bookings.</p>}
      {activeServices.length && (nationwide || activeAreas.length > 0) ? <OperationForm operation="window" label="Publish window">
        <div className="grid gap-3 sm:grid-cols-3">
          <Select name="serviceId" label="Service" required>{activeServices.map((entry) => <option value={entry.id} key={entry.id}>{entry.name}</option>)}</Select>
          <Select name="zip" label="ZIP coverage" required>{nationwide && <option value={nationwideWindowZip}>All US ZIP codes</option>}{activeAreas.map((area) => <option key={area.zip}>{area.zip}</option>)}</Select>
          {staffed ? <input type="hidden" name="capacity" value="1" /> : <Input type="number" min={1} name="capacity" label="Capacity" required />}
        </div>
        <DateFields />
      </OperationForm> : <p className="text-muted">Add an active service and ZIP before publishing windows.</p>}
      <div className="mt-5 grid gap-2">
        {windows.map(({ window, name }) => <details key={window.id} className="rounded-lg border border-edge p-3">
          <summary className="cursor-pointer">{rangeLabel(window.startsAt, window.endsAt)} · {name} · {window.zip === nationwideWindowZip ? "Nationwide" : window.zip}{!window.active && " · Inactive"}</summary>
          <OperationForm operation="window-settings" label="Save window" className="mt-3">
            <input type="hidden" name="id" value={window.id} />{staffed ? <input type="hidden" name="capacity" value={window.capacity} /> : <Input type="number" min={1} name="capacity" label="Capacity" defaultValue={window.capacity} required />}
            <Toggle label="Accept bookings" checked={window.active} />
          </OperationForm>
        </details>)}
      </div>
    </Panel>
    <Panel id="coverage" title="ZIP coverage">
      {nationwide && <p className="mb-3 text-sm text-muted">All US ZIP codes are enabled for nationwide windows.</p>}
      <OperationForm operation="area" label="Save ZIP">
        <Input name="zip" label="ZIP code" inputMode="numeric" pattern="[0-9]{5}" required />
        <Toggle label="Accept bookings" checked />
      </OperationForm>
      <ul className="mt-4 flex flex-wrap gap-2">{listedAreas.map((area) => <li key={area.zip} className="rounded-lg bg-cream px-3 py-1 text-sm">
        {area.zip} · {area.active ? "Active" : "Inactive"}
      </li>)}</ul>
    </Panel>
    <Panel id="catalog" title="Catalog and pricing">
      <details className="mb-4 rounded-lg border border-edge p-3">
        <summary className="mb-2 cursor-pointer font-semibold">New catalog entry</summary><CatalogEditor />
      </details>
      <div className="grid gap-2">
        {entries.map((entry) => <details className="rounded-lg border border-edge p-3" key={entry.id}>
          <summary className="mb-2 cursor-pointer font-medium">{entry.name} · {entry.kind}{!entry.active && " · Inactive"}</summary>
          <CatalogEditor entry={entry} />
          {entry.kind === "item" && <div className="mt-4 border-t border-edge pt-4">
            {extras.length ? <OperationForm operation="item-extras" label="Save available extras">
              <input type="hidden" name="itemId" value={entry.id} />
              <fieldset className="grid gap-2">
                <legend className="mb-2 font-semibold">Available extras for {entry.name}</legend>
                {extras.map((extra) => <label key={extra.id} className="flex min-h-9 items-center gap-2 text-sm">
                  <input type="checkbox" name="extraIds" value={extra.id}
                    defaultChecked={itemExtras.some((link) => link.itemId === entry.id && link.extraId === extra.id)} />
                  {extra.name}{!extra.active && " (hidden from booking)"}
                </label>)}
              </fieldset>
            </OperationForm> : <p className="text-sm text-muted">Add an Extra to the catalog to assign it to this item.</p>}
          </div>}
        </details>)}
      </div>
    </Panel>
  </Portal>;
}
