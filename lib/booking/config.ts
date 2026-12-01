export function bookingConfig() {
  const currency = process.env.BOOKING_CURRENCY;
  const timeZone = process.env.BOOKING_TIME_ZONE;
  const termsUrl = process.env.BOOKING_TERMS_URL;
  if (!currency || !timeZone || !termsUrl || !/^[A-Z]{3}$/.test(currency)) return null;
  try {
    if (new URL(termsUrl).protocol !== "https:") return null;
    const { maximumFractionDigits } = new Intl.NumberFormat("en", { style: "currency", currency }).resolvedOptions();
    new Intl.DateTimeFormat("en", { timeZone });
    return { currency, timeZone, termsUrl, scale: 10 ** (maximumFractionDigits ?? 2) };
  } catch {
    return null;
  }
}
