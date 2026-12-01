import { and, asc, eq, gt } from "drizzle-orm";
import { requireRole } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { shifts } from "@/lib/db/operations";
import { portalBookings } from "@/lib/portal/operations";
import { BookingCard, ProgressForm } from "@/components/portal/booking";
import { Panel, Pagination, Portal, pageNumber, rangeLabel } from "@/components/portal/shared";

export default async function Page({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const user = await requireRole("employee");
  const page = pageNumber((await searchParams).page);
  const [schedule, jobs] = await Promise.all([
    getDb().select().from(shifts).where(and(eq(shifts.employeeId, user.id), gt(shifts.endsAt, new Date())))
      .orderBy(asc(shifts.startsAt)).limit(50),
    portalBookings(user, 21, (page - 1) * 20),
  ]);
  return <Portal title="Employee portal" email={user.email}>
    <Panel title="Upcoming shifts">{schedule.length ? <ul className="grid gap-2">
      {schedule.map((shift) => <li key={shift.id}>{rangeLabel(shift.startsAt, shift.endsAt)}</li>)}
    </ul> : <p className="text-muted">No upcoming shifts.</p>}</Panel>
    <Panel title="Assigned jobs">
      {!jobs.length && <p className="text-muted">No jobs on this page.</p>}
      {jobs.slice(0, 20).map(({ booking, window }) => <BookingCard key={booking.id} booking={booking} window={window} showContact>
        <ProgressForm id={booking.id} status={booking.status} />
      </BookingCard>)}
      <Pagination page={page} next={jobs.length > 20} />
    </Panel>
  </Portal>;
}
