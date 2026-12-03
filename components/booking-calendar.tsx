"use client";

import { useState } from "react";
import { BookingIcon } from "./booking-icons";

const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const monthLabel = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
const dayLabel = new Intl.DateTimeFormat("en-US", { dateStyle: "full", timeZone: "UTC" });

export function BookingCalendar({ days, value, onChange }: {
  days: string[]; value: string; onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [viewMonth, setViewMonth] = useState("");
  const months = [...new Set(days.map((day) => day.slice(0, 7)))];
  const month = months.includes(viewMonth) ? viewMonth : months[0];
  const index = months.indexOf(month);
  const first = month ? new Date(month + "-01T00:00:00Z") : null;
  const count = first ? new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate() : 0;

  return <div className="booking-date" onKeyDown={(event) => {
    if (event.key === "Escape" && open) {
      setOpen(false);
      document.getElementById("booking-date-trigger")?.focus();
    }
  }}>
    <span id="booking-date-label">Select date</span>
    <button id="booking-date-trigger" type="button" className="booking-input booking-date-trigger" aria-labelledby="booking-date-label booking-date-value"
      aria-expanded={open && Boolean(first)} aria-controls="booking-date-calendar" disabled={!days.length} onClick={() => setOpen(!open)}>
      <span id="booking-date-value">{value ? dayLabel.format(new Date(value + "T00:00:00Z")) : "Select a date"}</span>
      <BookingIcon kind="calendar" size={22} />
    </button>
    {open && first && <div id="booking-date-calendar" className="booking-calendar" role="group" aria-label="Choose a date">
      <div className="booking-calendar-heading">
        <button type="button" aria-label="Previous month" disabled={index <= 0} onClick={() => setViewMonth(months[index - 1])}>‹</button>
        <strong aria-live="polite">{monthLabel.format(first)}</strong>
        <button type="button" aria-label="Next month" disabled={index >= months.length - 1} onClick={() => setViewMonth(months[index + 1])}>›</button>
      </div>
      <div className="booking-calendar-grid">
        {weekdays.map((weekday) => <span key={weekday}>{weekday}</span>)}
        {Array.from({ length: first.getUTCDay() }, (_, day) => <span key={"blank-" + day} />)}
        {Array.from({ length: count }, (_, index) => {
          const number = index + 1;
          const date = month + "-" + String(number).padStart(2, "0");
          return <button key={date} type="button" disabled={!days.includes(date)}
            aria-label={dayLabel.format(new Date(date + "T00:00:00Z"))} aria-pressed={date === value}
            onClick={() => { onChange(date); setOpen(false); document.getElementById("booking-date-trigger")?.focus(); }}>{number}</button>;
        })}
      </div>
    </div>}
  </div>;
}
