import { z } from "zod";

export const nationwideWindowZip = "00000";
export const customerZip = z.string().regex(/^(?!00000)\d{5}$/);

export function allUsZipsEnabled() {
  return process.env.BOOKING_ALLOW_ALL_US_ZIPS === "true";
}

export function windowMatchesZip(windowZip: string, zip: string) {
  return windowZip === nationwideWindowZip ? allUsZipsEnabled() : windowZip === zip;
}
