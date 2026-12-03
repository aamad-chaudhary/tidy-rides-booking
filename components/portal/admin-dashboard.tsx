
import { and, gte, lt, or } from "drizzle-orm";
import { Temporal } from "@js-temporal/polyfill";
import Link from "next/link";
import { getDb } from "@/lib/db";
import { bookings } from "@/lib/db/schema";
import { bookingConfig } from "@/lib/booking/config";
import { moneyLabel } from "./shared";

const ranges = [7, 30, 90];

export async function AdminDashboard({ range }: { range?: string }) {
  const days = ranges.includes(Number(range)) ? Number(range) : 30;
  const config = bookingConfig();
  const zone = config?.timeZone ?? "UTC";
  const today = Temporal.Now.plainDateISO(zone);
  const start = today.subtract({ days: days - 1 });
  const end = today.add({ days: 1 });
  const instant = (day: Temporal.PlainDate) => new Date(day.toZonedDateTime(zone).epochMilliseconds);
  const dateOf = (value: Date) => Temporal.Instant.fromEpochMilliseconds(value.getTime()).toZonedDateTimeISO(zone).toPlainDate();
  const rows = await getDb().select({
    createdAt: bookings.createdAt, paidAt: bookings.paidAt, currency: bookings.currency,
    status: bookings.status, paymentStatus: bookings.paymentStatus, total: bookings.total, refunded: bookings.refundedAmount,
  }).from(bookings).where(or(
    and(gte(bookings.createdAt, instant(start)), lt(bookings.createdAt, instant(end))),
    and(gte(bookings.paidAt, instant(start)), lt(bookings.paidAt, instant(end))),
  ));
  const step = days > 30 ? 7 : 1;
  const buckets = Array.from({ length: Math.ceil(days / step) }, (_, index) => ({
    day: start.add({ days: index * step }), count: 0, collected: 0,
  }));
  const bucket = (date: Date) => {
    const offset = start.until(dateOf(date)).days;
    return offset >= 0 && offset < days ? buckets[Math.floor(offset / step)] : undefined;
  };
  let completed = 0;
  for (const row of rows) {
    const created = bucket(row.createdAt);
    if (created && row.status !== "awaiting_payment" && row.paymentStatus !== "expired") {
      created.count++;
      if (row.status === "completed") completed++;
    }
    const paid = row.paidAt && bucket(row.paidAt);
    if (paid && row.currency === config?.currency) paid.collected += row.total - row.refunded;
  }
  const count = buckets.reduce((sum, value) => sum + value.count, 0);
  const net = buckets.reduce((sum, value) => sum + value.collected, 0);
  const dateLabel = (date: Temporal.PlainDate) => date.toLocaleString("en-US", { month: "short", day: "numeric" });
  const bucketLabel = (day: Temporal.PlainDate) => step === 1 ? dateLabel(day)
    : dateLabel(day) + " – " + dateLabel(Temporal.PlainDate.compare(day.add({ days: step - 1 }), today) > 0 ? today : day.add({ days: step - 1 }));
  const series = [
    { label: "Bookings created", values: buckets.map((value) => value.count), format: String, color: "bg-ink" },
    ...(config ? [{ label: "Payments collected after refunds", values: buckets.map((value) => value.collected),
      format: (value: number) => moneyLabel(value, config.currency), color: "bg-emerald-600" }] : []),
  ];
  return <div className="grid gap-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-muted">{dateLabel(start)} – {dateLabel(today)}, {today.year} · {zone}</p>
      <nav aria-label="Analytics period" className="flex flex-wrap gap-1 rounded-lg border border-edge bg-white p-1">
        {ranges.map((value) => <Link key={value} href={"/admin?range=" + value} aria-current={days === value ? "page" : undefined}
          className={"rounded-md px-3 py-2 text-sm " + (days === value ? "bg-ink text-white" : "hover:bg-cream")}>{value} days</Link>)}
      </nav>
    </div>
    <dl className="grid gap-3 sm:grid-cols-3">
      {[["Bookings created", count], ["Completed from these bookings", completed], ["Collected after refunds", config ? moneyLabel(net, config.currency) : "—"]].map(([label, value]) =>
        <div key={label} className="rounded-xl border border-edge bg-white p-5"><dt className="text-sm text-muted">{label}</dt>
          <dd className="mt-2 text-3xl font-semibold tabular-nums">{value}</dd></div>)}
    </dl>
    <section className="rounded-xl border border-edge bg-white p-4 sm:p-6" aria-labelledby="analytics-trends">
      <h2 id="analytics-trends" className="text-xl font-semibold">Booking trends</h2>
      <p className="mt-1 text-sm text-muted">Bookings are grouped by creation date. Payments are grouped by the date received.</p>
      <div className="mt-5 grid gap-5 xl:grid-cols-2">
        {series.map(({ label, values, format, color }) => {
          const max = Math.max(0, ...values);
          return <figure key={label} className="min-w-0 rounded-lg border border-edge p-3 sm:p-4">
            <figcaption className="mb-2 text-sm font-semibold">{label}</figcaption>
            {max > 0 ? <div className="flex h-36 items-end gap-0.5 border-b border-edge sm:gap-1" aria-hidden="true">
              {values.map((value, index) => <div key={index} className={"min-w-0 flex-1 rounded-t-sm " + color}
                title={bucketLabel(buckets[index].day) + " · " + format(value)} style={{ height: (value / max) * 100 + "%" }} />)}
            </div> : <p className="grid h-36 place-items-center rounded-lg bg-cream px-2 text-center text-sm text-muted">No activity in this period</p>}
            <div className="mt-2 flex justify-between text-xs text-muted" aria-hidden="true"><span>{dateLabel(start)}</span><span>{dateLabel(today)}</span></div>
          </figure>;
        })}
      </div>
      <details className="mt-4 text-sm">
        <summary className="cursor-pointer font-medium">View chart data</summary>
        <div className="mt-3 overflow-x-auto"><table className="w-full border-collapse text-left">
          <thead><tr><th scope="col" className="p-2">{step === 1 ? "Date" : "Dates"}</th>
            {series.map(({ label }) => <th scope="col" className="p-2 text-right" key={label}>{label}</th>)}</tr></thead>
          <tbody>{buckets.map(({ day }, index) => <tr key={day.toString()} className="border-t border-edge">
            <th scope="row" className="p-2 font-normal">{bucketLabel(day)}</th>
            {series.map(({ label, format, values }) => <td key={label} className="p-2 text-right tabular-nums">{format(values[index])}</td>)}
          </tr>)}</tbody>
        </table></div>
      </details>
    </section>
  </div>;
}
