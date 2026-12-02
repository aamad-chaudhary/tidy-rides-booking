"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import type { catalog as catalogTable } from "@/lib/db/schema";
import { taxFor } from "@/lib/booking/price";
import { BookingTermsDialog } from "./booking-terms-dialog";
import { Button } from "./ui/button";

type Catalog = (typeof catalogTable.$inferSelect)[];
type Window = { id: string; startsAt: string; endsAt: string };
const inputStyle = "min-h-11 w-full rounded-lg border border-edge bg-white px-3 py-2";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return <fieldset className="min-w-0 border-b border-edge px-5 pt-3 pb-5 sm:px-7">
    <legend className="px-1 pt-5 font-semibold">{title}</legend>{children}
  </fieldset>;
}

export function BookingForm({ catalog, config, methods, smsAvailable }: {
  catalog: Catalog;
  methods: { cash: boolean; card: boolean };
  smsAvailable: boolean;
  config: { currency: string; scale: number; timeZone: string; termsUrl: string; useTermsDialog: boolean; taxBasisPoints: number };
}) {
  const services = catalog.filter((row) => row.kind === "service");
  const frequencies = catalog.filter((row) => row.kind === "frequency");
  const [serviceId, setService] = useState(services[0].id);
  const [frequencyId, setFrequency] = useState(frequencies[0].id);
  const [zip, setZip] = useState("");
  const [windows, setWindows] = useState<Window[]>([]);
  const [windowId, setWindow] = useState("");
  const [availability, setAvailability] = useState("");
  const [checkedKey, setCheckedKey] = useState("");
  const [checking, setChecking] = useState(false);
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [extras, setExtras] = useState<string[]>([]);
  const [requestId, setRequestId] = useState<string>();
  const [reference, setReference] = useState<string>();
  const [paymentMethod, setPaymentMethod] = useState<"cash" | "card">(methods.cash ? "cash" : "card");
  const [checkoutUrl, setCheckoutUrl] = useState<string>();
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const selectionKey = zip + "/" + serviceId;
  const visibleWindows = selectionKey === checkedKey ? windows : [];
  const selectedWindow = visibleWindows.find((window) => window.id === windowId);
  const items = Object.entries(quantities).filter(([, quantity]) => quantity > 0)
    .map(([id, quantity]) => ({ id, quantity }));
  const lines = catalog.flatMap((row) => {
    const quantity = row.id === serviceId || row.id === frequencyId || extras.includes(row.id)
      ? 1 : quantities[row.id] ?? 0;
    return quantity > 0 ? [{ ...row, quantity }] : [];
  });
  const subtotal = lines.reduce((sum, row) => sum + row.price * row.quantity, 0);
  const tax = taxFor(subtotal, config.taxBasisPoints);
  const total = subtotal + tax;
  const frequency = frequencies.find((row) => row.id === frequencyId);
  const money = new Intl.NumberFormat("en", { style: "currency", currency: config.currency });
  const formatPrice = (value: number) => money.format(value / config.scale);
  const date = new Intl.DateTimeFormat("en", {
    timeZone: config.timeZone, weekday: "short", month: "short", day: "numeric",
    hour: "numeric", minute: "2-digit", timeZoneName: "short",
  });
  const labelWindow = (window: Window) => date.formatRange(new Date(window.startsAt), new Date(window.endsAt));

  async function checkAvailability() {
    setChecking(true);
    setCheckedKey("");
    setWindows([]);
    setWindow("");
    setAvailability("");
    try {
      const params = new URLSearchParams({ zip, serviceId });
      const response = await fetch("/api/availability?" + params.toString());
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      setCheckedKey(selectionKey);
      setWindows(result.windows);
      setAvailability(result.covered
        ? result.windows.length ? "Choose an available appointment below." : "No appointments are currently available."
        : "This ZIP is outside the service area.");
    } catch (error) {
      setCheckedKey(selectionKey);
      setAvailability(error instanceof Error ? error.message : "Unable to check availability.");
    } finally {
      setChecking(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedWindow || submitting || !items.length) return;
    const fields = new FormData(event.currentTarget);
    if (!fields.has("terms")) {
      setError("Open and accept the booking terms before submitting.");
      return;
    }
    const id = requestId ?? crypto.randomUUID();
    setRequestId(id);
    setError("");
    setSubmitting(true);
    try {
      const response = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requestId: id, paymentMethod, zip, serviceId, windowId, frequencyId, items, extras, expectedTotal: total,
          name: fields.get("name"), email: fields.get("email"), phone: fields.get("phone"),
          address: fields.get("address"), notes: fields.get("notes"), smsConsent: fields.has("sms"),
          termsAccepted: fields.has("terms"), termsUrl: config.termsUrl,
        }),
      });
      const result = await response.json();
      if (!response.ok) {
        if (response.status < 500) setRequestId(undefined);
        throw new Error(result.error);
      }
      setReference(result.id);
      setCheckoutUrl(result.checkoutUrl ?? undefined);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Unable to complete your booking.");
    } finally {
      setSubmitting(false);
    }
  }

  if (checkoutUrl) return <section className="rounded-xl border border-edge bg-white p-6">
    <h2 className="text-xl font-semibold">Complete your payment</h2>
    <p className="mt-2">Your appointment is confirmed after payment.</p>
    <a className="mt-4 inline-block rounded-lg bg-ink px-5 py-3 font-semibold text-cream" href={checkoutUrl} target="_blank" rel="noopener noreferrer">
      Continue to secure checkout (opens in a new tab)
    </a>
  </section>;

  if (reference) return <section className="rounded-xl border border-edge bg-white p-6" role="status">
    <h2 className="text-xl font-semibold">Your booking is confirmed</h2>
    <p className="mt-2">{selectedWindow && labelWindow(selectedWindow)}</p>
    <p>Booking reference <strong className="break-all">{reference}</strong></p>
    <p>{paymentMethod === "cash" ? "Amount due in cash" : "Total paid"} <strong>{formatPrice(total)}</strong></p>
  </section>;

  return <form onSubmit={submit} className="grid items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
    <div className="rounded-xl border border-edge bg-white">
      <Section title="Service area">
        <label className="block text-sm font-medium" htmlFor="zip">ZIP code</label>
        <input className={inputStyle + " mt-1 max-w-48"} id="zip" required inputMode="numeric" autoComplete="postal-code"
          maxLength={5} pattern="[0-9]{5}" value={zip} onChange={(event) => { setZip(event.target.value); setWindow(""); }} />
      </Section>
      <Section title="Service option">
        <div className="flex flex-wrap gap-2">{services.map((row) => <label key={row.id}
          className="flex cursor-pointer items-center gap-2 rounded-lg border border-edge px-3 py-2 has-checked:bg-ink has-checked:text-cream">
          <input type="radio" name="service" checked={row.id === serviceId}
            onChange={() => { setService(row.id); setWindow(""); }} />{row.name}
        </label>)}</div>
      </Section>
      <Section title="Frequency">
        <select aria-label="Frequency" className={inputStyle} value={frequencyId} onChange={(event) => setFrequency(event.target.value)}>
          {frequencies.map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}
        </select>
        {Boolean(frequency?.repeatMonths) && <p className="mt-2 text-sm text-muted">We’ll remind you to book again. Each appointment is booked and paid separately.</p>}
      </Section>
      <Section title="Select your items">
        <div className="grid gap-2 sm:grid-cols-2">{catalog.filter((row) => row.kind === "item").map((row) =>
          <label className="flex items-center justify-between gap-3 rounded-lg border border-edge p-3" key={row.id}>
            <span>{row.name}<span className="block text-sm text-muted">{formatPrice(row.price)} each</span></span>
            <input type="number" className={inputStyle + " max-w-20"} min={0} max={row.maxQuantity} step={1}
              aria-label={row.name + " quantity"} value={quantities[row.id] ?? ""}
              placeholder="0" onChange={(event) => setQuantities({ ...quantities, [row.id]: Number(event.target.value) })} />
          </label>)}</div>
      </Section>
      {catalog.some((row) => row.kind === "extra") && <Section title="Select extras">
        <div className="grid gap-2">{catalog.filter((row) => row.kind === "extra").map((row) => <label key={row.id} className="flex items-center gap-2">
          <input type="checkbox" checked={extras.includes(row.id)}
            onChange={(event) => setExtras(event.target.checked ? [...extras, row.id] : extras.filter((id) => id !== row.id))} />
          {row.name} · {formatPrice(row.price)}
        </label>)}</div>
      </Section>}
      <Section title="Appointment date and time">
        <Button disabled={!/^\d{5}$/.test(zip) || checking} onClick={checkAvailability}>
          {checking ? "Checking…" : "Check availability"}
        </Button>
        <p className="mt-2 text-sm text-muted" role="status">{selectionKey === checkedKey && availability}</p>
        {visibleWindows.length > 0 && <select aria-label="Appointment window" required className={inputStyle + " mt-2"}
          value={windowId} onChange={(event) => setWindow(event.target.value)}>
          <option value="">Choose a window</option>
          {visibleWindows.map((window) => <option key={window.id} value={window.id}>{labelWindow(window)}</option>)}
        </select>}
      </Section>
      <Section title="Customer details">
        <div className="grid gap-3 sm:grid-cols-2">
          {[
            { name: "name", label: "Full name", type: "text", autocomplete: "name", max: 160 },
            { name: "email", label: "Email", type: "email", autocomplete: "email", max: 254 },
            { name: "phone", label: "Phone", type: "tel", autocomplete: "tel", max: 32 },
            { name: "address", label: "Service address", type: "text", autocomplete: "street-address", max: 500 },
          ].map((field) => <label className="grid gap-1 text-sm font-medium" key={field.name}>{field.label}
            <input required name={field.name} type={field.type} autoComplete={field.autocomplete} maxLength={field.max} className={inputStyle} />
          </label>)}
        </div>
      </Section>
      <Section title="Special notes or instructions">
        <textarea name="notes" aria-label="Special notes or instructions" rows={3} maxLength={2000} className={inputStyle} />
      </Section>
      <Section title="Payment information">
        <div className="grid gap-2">
          {methods.cash && <label className="flex items-center gap-2"><input type="radio" name="payment" checked={paymentMethod === "cash"}
            onChange={() => setPaymentMethod("cash")} /> Pay in cash at your appointment</label>}
          {methods.card && <label className="flex items-center gap-2"><input type="radio" name="payment" checked={paymentMethod === "card"}
            onChange={() => setPaymentMethod("card")} /> Pay by card using Stripe Checkout</label>}
        </div>
        {smsAvailable && <label className="mt-4 flex items-start gap-2"><input className="mt-1" type="checkbox" name="sms" /> Send booking updates by SMS. Include your phone country code above.</label>}
        {config.useTermsDialog ? <BookingTermsDialog url={config.termsUrl} accepted={acceptedTerms}
          onAccept={() => { setAcceptedTerms(true); setError(""); }} /> : <label className="mt-3 flex items-start gap-2"><input className="mt-1" type="checkbox" name="terms" required />
          <span>I accept the <a className="underline" href={config.termsUrl} target="_blank" rel="noreferrer">booking terms</a>.</span>
        </label>}
      </Section>
    </div>
    <aside className="rounded-xl border border-edge bg-white p-5 lg:sticky lg:top-6">
      <h2 className="text-lg font-semibold">Booking summary</h2>
      <ul className="mt-3 grid gap-2 text-sm">{lines.map((line) => <li key={line.id} className="flex justify-between gap-2">
        <span>{line.quantity > 1 && line.quantity + " × "}{line.name}</span><span>{formatPrice(line.price * line.quantity)}</span>
      </li>)}</ul>
      {tax > 0 && <p className="mt-3 flex justify-between gap-2 text-sm"><span>Tax</span><span>{formatPrice(tax)}</span></p>}
      {selectedWindow && <p className="mt-3 text-sm">{labelWindow(selectedWindow)}</p>}
      <p className="mt-4 flex justify-between border-t border-edge pt-3 font-serif text-2xl font-semibold text-forest" aria-live="polite">
        <span>Total</span><span>{formatPrice(total)}</span>
      </p>
      <Button type="submit" className="mt-4 w-full" disabled={!selectedWindow || !items.length || submitting}>
        {submitting ? "Booking…" : "Book appointment"}
      </Button>
      {error && <p role="alert" className="mt-3 text-sm text-red-800">{error}</p>}
    </aside>
  </form>;
}
