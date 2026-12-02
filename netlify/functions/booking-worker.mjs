export default async function bookingWorker() {
  const origin = process.env.APP_ORIGIN;
  const secret = process.env.NOTIFICATION_WORKER_SECRET;
  if (!origin || !secret || secret.length < 32) return new Response(null, { status: 204 });

  const target = new URL(origin);
  if (target.protocol !== "https:" || target.origin !== origin) throw new Error("Set APP_ORIGIN to the public HTTPS origin.");

  const response = await fetch(new URL("/api/internal/notifications", target), {
    method: "POST",
    headers: { Authorization: "Bearer " + secret },
    redirect: "error",
    signal: AbortSignal.timeout(25_000),
  });
  if (!response.ok) throw new Error("Booking worker returned HTTP " + response.status);
  return new Response(null, { status: 204 });
}
