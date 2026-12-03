import { paymentMethods } from "@/lib/integrations/payments";
import { smsEnabled } from "@/lib/integrations/providers";
import { bookingConfig } from "@/lib/booking/config";
import { listCatalog } from "@/lib/booking/service";
import { BookingForm } from "./booking-form";
import { BookingIcon } from "./booking-icons";
import "./booking.css";

export async function BookingPage({ embedded = false }: { embedded?: boolean }) {
  const config = bookingConfig();
  const methods = paymentMethods();
  const enabled = config && (methods.cash || methods.card);
  const catalog = enabled ? await listCatalog().catch(() => []) : [];
  const ready = ["service", "frequency", "item"].every((kind) => catalog.some((row) => row.kind === kind));
  return <div className="tidy-booking">
    {!embedded && <header className="booking-header">
      <div className="booking-nav-frame">
        <a className="booking-brand" href="/book"><BookingIcon kind="brand" size={24} />Tidy Rides</a>
        <nav aria-label="Main"><a className="booking-nav-current" href="#book">Book Now</a><a href="/sign-in">Login/Sign Up</a></nav>
      </div>
    </header>}
    <main>
      <div className="booking-intro">
        <h1>Cleaner seats. Happier rides.</h1>
        <p>Professional car seat and stroller cleaning with convenient pickup and delivery. Choose your items, pick a date and book in about a minute.</p>
      </div>
      <div className="booking-category"><span>Car Seat and Stroller Cleaning</span></div>
      <div id="book" className="booking-shell">
        {config && ready ? <BookingForm catalog={catalog} config={config} methods={methods} smsAvailable={smsEnabled()} /> : (
          <section className="booking-card booking-unavailable">
            <h2 className="text-lg font-semibold">Online booking is currently unavailable</h2>
            <p className="mt-2 text-muted">Please check back later for appointments.</p>
          </section>
        )}
      </div>
    </main>
    {!embedded && <footer className="booking-header">
      <div className="booking-footer-frame">
        <a className="booking-brand" href="/book">Tidy Rides</a>
        <nav aria-label="Footer">
          <a href="#book">Book Now</a><a href="/sign-in">Login/Sign Up</a>
          {config && <a href={config.termsUrl}>Terms &amp; Conditions</a>}
        </nav>
      </div>
    </footer>}
  </div>;
}
