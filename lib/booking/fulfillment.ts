import { sql } from "drizzle-orm";
import { catalog } from "@/lib/db/schema";

export const pickupAndDeliveryService = sql`lower(trim(${catalog.name})) in ('pickup & delivery', 'pickup and delivery')`;
