import { bookingConfig } from "@/lib/booking/config";
import { listCatalog } from "@/lib/booking/service";
import { BookingForm } from "./booking-form";

export async function BookingPage({ embedded = false }: { embedded?: boolean }) {
  const config = bookingConfig();
  const enabled = config && process.env.BOOKING_ALLOW_CASH === "true";
  const catalog = enabled ? await listCatalog().catch(() => []) : [];
  const ready = ["service", "frequency", "item"].every((kind) => catalog.some((row) => row.kind === kind));
  return (
    <>
      {!embedded && <header className="border-b border-edge bg-white">
        <div className="mx-auto max-w-6xl px-5 py-4 font-serif text-2xl font-semibold">Tidy Rides</div>
      </header>}
      <main className="mx-auto max-w-6xl px-5 py-9">
        <h1 className="font-serif text-4xl font-semibold tracking-tight sm:text-5xl">Book your cleaning</h1>
        <p className="mt-2 mb-8 text-muted">Car seat and stroller cleaning</p>
        {config && ready ? <BookingForm catalog={catalog} config={config} /> : (
          <section className="max-w-xl rounded-xl border border-edge bg-white p-6">
            <h2 className="text-lg font-semibold">Online booking is currently unavailable</h2>
            <p className="mt-2 text-muted">Please check back later for appointments.</p>
          </section>
        )}
      </main>
    </>
  );
}
