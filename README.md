# Tidy Rides Booking

Standalone service booking and operations platform. No marketing website.

## Scope
- `/book`: public booking page matching the supplied design.
- `/embed/book`: iframe-friendly booking page.
- `/admin`: owner management, scheduling and employee assignment.
- `/employee`: assigned jobs and progress updates.
- `/customer`: customer booking management.

## Architecture
Proposed: Next.js, TypeScript, PostgreSQL, Drizzle ORM, server-side authorization and pricing. External payments and notifications will use test integrations first.

## Status
Project initialization only. Not yet runnable or production ready. Business rules and the uploaded design must be verified before implementing the booking flow. Never commit credentials or customer data.
