"use client";

import { useRef } from "react";
import { BookingTermsContent } from "./booking-terms-content";
import { Button } from "./ui/button";

export function BookingTermsDialog({ url, accepted, onAccept }: {
  url: string; accepted: boolean; onAccept: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  return <>
    <p className="mt-3 text-sm">
      <a className="font-medium underline underline-offset-2" href={url} aria-haspopup="dialog" onClick={(event) => {
        if (!dialog.current?.showModal) return;
        event.preventDefault();
        dialog.current.showModal();
      }}>Booking terms</a>
      {accepted ? <span role="status"> · Accepted</span> : <span> · Acceptance required</span>}
    </p>
    {accepted && <input type="hidden" name="terms" value="accepted" />}
    <dialog ref={dialog} aria-labelledby="booking-terms-heading"
      className="m-auto max-h-[85dvh] w-[calc(100%_-_2rem)] max-w-xl overflow-y-auto rounded-xl border border-edge bg-white p-6 text-ink backdrop:bg-ink/55">
      <h2 id="booking-terms-heading" className="mb-4 font-serif text-3xl">Booking terms</h2>
      <BookingTermsContent />
      <div className="mt-6 flex flex-wrap gap-3">
        <Button variant="outline" onClick={() => dialog.current?.close()}>Close</Button>
        <Button onClick={() => { onAccept(); dialog.current?.close(); }}>Accept booking terms</Button>
      </div>
    </dialog>
  </>;
}
