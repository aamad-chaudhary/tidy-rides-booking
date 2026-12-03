export function BookingIcon({ kind, size = 44 }: { kind: string; size?: number }) {
  const shapes: Record<string, React.ReactNode> = {
    seat: <><path d="M14 40V22a10 10 0 0 1 10-10h4a8 8 0 0 1 8 8v20" /><path d="M14 30h22M12 40h26" /></>,
    stroller: <><path d="M8 12h6l4 18h18M18 30a14 14 0 0 1 14-14h6v14" /><circle cx="20" cy="38" r="3" /><circle cx="34" cy="38" r="3" /></>,
    base: <><rect x="8" y="26" width="32" height="10" rx="3" /><path d="M12 26v-6h16v6M12 40h24" /></>,
    drop: <path d="M24 8c6 8 10 13 10 19a10 10 0 0 1-20 0c0-6 4-11 10-19z" />,
    wind: <path d="M8 18h22a5 5 0 1 0-5-5M8 26h30a5 5 0 1 1-5 5M8 34h14" />,
    shield: <path d="M24 8l13 5v10c0 8-4 13-13 17-9-4-13-9-13-17V13l13-5zM18 24l4 4 8-8" />,
    calendar: <><rect x="7" y="10" width="34" height="30" rx="4" /><path d="M7 20h34M16 6v8M32 6v8" /></>,
    check: <><circle cx="24" cy="24" r="19" /><path d="m15 24 6 6 12-12" /></>,
    brand: <path d="M24 6v12m0 12v12M6 24h12m12 0h12" />,
  };
  return <svg width={size} height={size} viewBox="0 0 48 48" fill="none" stroke="currentColor"
    strokeWidth={kind === "brand" ? 3.2 : 2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {shapes[kind] ?? shapes.seat}
  </svg>;
}
