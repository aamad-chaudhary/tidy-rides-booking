import { coverageQuery, listWindows } from "@/lib/booking/service";

export async function GET(request: Request) {
  const input = coverageQuery.safeParse(Object.fromEntries(new URL(request.url).searchParams));
  if (!input.success) return Response.json({ error: "Enter a valid ZIP and choose a service." }, { status: 400 });
  try {
    return Response.json(await listWindows(input.data), { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "Availability is temporarily unavailable." }, { status: 503 });
  }
}
