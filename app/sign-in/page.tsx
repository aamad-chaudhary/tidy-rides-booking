import { SignInForm } from "./form";

export default function Page() {
  return <main className="mx-auto max-w-md px-5 py-12">
    <a className="text-sm underline" href="/book">Back to booking</a>
    <h1 className="my-5 font-serif text-4xl">Sign in to Tidy Rides</h1>
    <div className="rounded-xl border border-edge bg-white p-5"><SignInForm /></div>
  </main>;
}
