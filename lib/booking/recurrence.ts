import { Temporal } from "@js-temporal/polyfill";

export function nextCleaning(date: Date, months: number, timeZone: string) {
  return new Date(Temporal.Instant.fromEpochMilliseconds(date.getTime())
    .toZonedDateTimeISO(timeZone).add({ months }).epochMilliseconds);
}
