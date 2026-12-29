# Waitlist system design

Synthetic design, PS-001. Booking service owns class/slot capacity and waitlist ordering; client UI interacts through the existing boundary. Notification worker consumes a cancellation event after durable transaction. Domain invariant: at most one active waitlist entry per client/class and no offered slot twice. Alternative: synchronously send email in cancellation transaction (rejected because an external failure delays slot release). Preserve existing deployment topology; inspect LikeC4 project for actual boundaries before implementation.

```mermaid
flowchart LR
  Client --> Booking
  Booking --> Store
  Booking --> Outbox
  Outbox --> Notification
  Notification --> Client
```

Contract subject to implementation review. Verify ordering, idempotency, timeout/retry, failure recovery, dependency direction and one-minute PS-001/AC-001. Diagram is proposed, not implementation evidence.
