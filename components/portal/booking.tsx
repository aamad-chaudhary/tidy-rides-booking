import type { ReactNode } from "react";
import type { appointmentWindows, bookings } from "@/lib/db/schema";
import { OperationForm } from "./form";
import { displayStatus, moneyLabel, rangeLabel } from "./shared";

export function BookingCard({ booking, window, showContact, showPayment, children }: {
  booking: typeof bookings.$inferSelect; window: typeof appointmentWindows.$inferSelect;
  showContact?: boolean; showPayment?: boolean; children?: ReactNode;
}) {
  return <article className="grid gap-3 border-t border-edge py-4 first:border-t-0">
    <div className="flex flex-wrap items-baseline justify-between gap-2">
      <h3 className="text-lg font-semibold">{rangeLabel(window.startsAt, window.endsAt)}</h3>
      <span className="rounded-full bg-cream px-3 py-1 text-sm font-medium">{displayStatus(booking.status)}</span>
    </div>
    <p className="text-sm text-muted">Reference <span className="break-all">{booking.id}</span></p>
    <ul className="grid gap-1 text-sm">
      {booking.lines.map((line) => <li key={line.attachedTo ? line.attachedTo.itemId + ":" + line.attachedTo.unit + ":" + line.id : line.id}>
        {line.quantity > 1 && line.quantity + " × "}{line.name}
        {line.attachedTo && <span className="text-muted"> · {line.attachedTo.itemName} {line.attachedTo.unit}</span>}
      </li>)}
    </ul>
    {showContact && <div className="grid gap-1 text-sm">
      <p>{booking.name} · {booking.phone}</p><p>{booking.address}{booking.additionalContact?.apartment && ", " + booking.additionalContact.apartment}, {booking.serviceZip ?? window.zip}</p>
      {booking.additionalContact?.secondaryPhone && <p>Secondary phone {booking.additionalContact.secondaryPhone}</p>}
      {booking.additionalContact?.secondaryEmail && <p>Secondary email {booking.additionalContact.secondaryEmail}</p>}
      {booking.notes && <p className="whitespace-pre-wrap break-words text-muted">{booking.notes}</p>}
    </div>}
    {showPayment && <div className="text-sm">
      <p>{moneyLabel(booking.total, booking.currency)} · {displayStatus(booking.paymentMethod)} · {displayStatus(booking.paymentStatus)}</p>
      {booking.paidAt && <p>Payment recorded {new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" }).format(booking.paidAt)}</p>}
      {booking.refundedAmount > 0 && <p>Refunded {moneyLabel(booking.refundedAmount, booking.currency)}</p>}
    </div>}
    {children}
  </article>;
}

export function ProgressForm({ id, status }: { id: string; status: string }) {
  if (status !== "confirmed" && status !== "in_progress") return null;
  return <OperationForm operation="progress" label={status === "confirmed" ? "Start job" : "Complete job"}>
    <input type="hidden" name="bookingId" value={id} />
    <input type="hidden" name="status" value={status === "confirmed" ? "in_progress" : "completed"} />
  </OperationForm>;
}
