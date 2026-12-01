# Tidy Rides Booking

Standalone service booking and operations platform. No marketing website.

## Scope
- `/book`: public booking page matching the supplied design.
- `/embed/book`: iframe-friendly booking page.
- `/admin`: owner management, scheduling and employee assignment.
- `/employee`: assigned jobs and progress updates.
- `/customer`: customer booking management.

## Setup and current status

Requires Node.js 22 and PostgreSQL. Run npm ci, then set the variables listed in .env.example for Next.js and export DATABASE_URL in the terminal before running npm run db:migrate. Run npm run dev and open /book.

The reservation form stays closed until cash booking is enabled and the database contains active service, frequency and item entries. Configure only approved offerings. Publish appointment_windows rows tied to active service_areas and services. Set capacity and UTC start/end times for each window. Catalog prices are integers in the configured currency's minor units. Use one-time frequency entries until recurrence is implemented.

Embed /embed/book on an approved HTTPS origin using an iframe with a descriptive title. Set BOOKING_EMBED_ORIGINS to a comma-separated list of exact HTTPS origins before building. Guest bookings require no iframe cookies.

This milestone implements guest cash reservations. Portals, staff scheduling, recurring bookings, card payments and notification delivery are planned in docs/roadmap.md.
