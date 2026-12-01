# Implementation roadmap

1. Inspect the local Git repository and HTML reference. Commit product requirements, architecture and contribution guidance.
2. Install the application dependencies, scaffold Next.js and add Drizzle schema and migrations. Verify type checking and build.
3. Implement configurable catalog, ZIP coverage, booking quotes and capacity-safe reservations. Build the shared standalone and iframe form and verify desktop and mobile behavior.
4. Add verified sign-in, server-side RBAC and customer booking access. Build staff shifts, assignment and status workflow and add admin configuration.
5. Integrate checkout and verified webhooks, followed by transactional email and consent-based SMS. Verify retries, expired checkout and duplicate events.
6. Run database and browser tests for booking, embed, role isolation, capacity, assignment and provider callbacks. Document operational setup and known deployment dependencies.
