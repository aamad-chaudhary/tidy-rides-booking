export default async function Page({ searchParams }: { searchParams: Promise<{ result?: string }> }) {
  const { result } = await searchParams;
  return <main className="mx-auto max-w-xl px-5 py-14">
    <h1 className="font-serif text-4xl">{result === "complete" ? "Payment submitted" : "Checkout closed"}</h1>
    <p className="my-4 text-muted">{result === "complete"
      ? "Your booking will appear in your account once the payment is confirmed. Sign in with the email you used to book."
      : "If you still have the booking form open, return to it to resume checkout."}</p>
    <a className="underline" href="/sign-in">Open my account</a>
  </main>;
}
