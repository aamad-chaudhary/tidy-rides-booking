# Architecture

Use Next.js App Router with TypeScript, Tailwind CSS and shadcn/ui components. The public booking and iframe share a form and server-side booking service. Portal pages and API handlers apply role and ownership checks on every protected operation.

PostgreSQL stores the catalog, coverage, appointment windows, users, bookings, shifts, assignments and integration state. Version the schema with Drizzle migrations. Store UTC timestamps and display the configured business timezone. Snapshot accepted prices and use transactions when reserving capacity, rescheduling or assigning jobs. Revalidate price and available capacity when accepting a booking.

Use authenticated sessions for portals and support guest reservations in the iframe without depending on third-party cookies. Link guest records only after verifying email ownership. Restrict frame embedding to configured origins. Keep staff provisioning under administrative control.

Use Stripe-hosted checkout for card payments. Confirm payment from verified webhook events and treat repeated events idempotently. Queue email and consent-based SMS through configurable adapters. Record delivery attempts and retry transient failures. Keep payment card data with the payment provider.

The original design bundles preview data including sample ZIP, prices, calendar and payment selections. Production values come from the database or deployment configuration.
