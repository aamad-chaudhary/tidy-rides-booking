import { paymentMethods } from "@/lib/integrations/payments";
import { smsEnabled } from "@/lib/integrations/providers";
import { bookingConfig } from "@/lib/booking/config";
import { listCatalog } from "@/lib/booking/service";
import { BookingForm } from "./booking-form";

export async function BookingPage({ embedded = false }: { embedded?: boolean }) {
  const config = bookingConfig();
  const methods = paymentMethods();
  const enabled = config && (methods.cash || methods.card);
  const catalog = enabled ? await listCatalog().catch(() => []) : [];
  const ready = ["service", "frequency", "item"].every((kind) => catalog.some((row) => row.kind === kind));
  return (
    <>
      {!embedded && <header className="border-b border-edge bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4"><span className="font-serif text-2xl font-semibold">Tidy Rides</span><a className="text-sm font-semibold underline" href="/sign-in">My account</a></div>
      </header>}
      <main className="mx-auto max-w-6xl px-5 py-9">
        <h1 className="font-serif text-4xl font-semibold tracking-tight sm:text-5xl">Book your cleaning</h1>
        <p className="mt-2 mb-8 text-muted">Car seat and stroller cleaning</p>
        {config && ready ? <BookingForm catalog={catalog} config={config} methods={methods} smsAvailable={smsEnabled()} /> : (
          <section className="max-w-xl rounded-xl border border-edge bg-white p-6">
            <h2 className="text-lg font-semibold">Online booking is currently unavailable</h2>
            <p className="mt-2 text-muted">Please check back later for appointments.</p>
          </section>
        )}
      </main>
    </>
  );
}
