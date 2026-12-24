# Events module integration guide

This guide describes the Events module contracts for I-BE01 through I-BE04 and
the remaining hand-off points for Reservations, Auth, and Redis. The module is
mounted by `server/src/index.js` at `/api/events`.

## Architecture

The module uses CommonJS and is organized as follows:

- `routes/events.routes.js`: route declarations and middleware order.
- `controllers/events.controller.js`: HTTP status codes and the common
  `{ success, data }` response envelope.
- `routes/events.validation.js`: Joi schemas for search, path IDs, creation,
  and updates.
- `services/events.service.js`: event mapping, authorization checks, MongoDB
  coordination, and PostgreSQL transaction orchestration.
- `repositories/event.repository.js`: parameterized PostgreSQL queries.
- `providers/availability.provider.js`: reads the shared
  `v_event_seats` view.
- `providers/event-details.provider.js`: owns the MongoDB client and
  `event_details` collection access.
- `providers/events-cache.provider.js`: the Events-owned cache invalidation
  seam; it does not implement Redis.
- `middlewares/authMock.middleware.js`: temporary Events-local identity
  adapter.

The existing `events` table and `v_event_seats` view are defined by the existing
migrations. The module does not modify or run migrations.

## Routes

All successful responses use `{ "success": true, "data": ... }`. Errors use
`{ "success": false, "message": "...", "fields": [...] }` when validation
fields are available.

| Method and path | Access | Behavior |
| --- | --- | --- |
| `GET /api/events` | Public | Published catalogue, filters and pagination. |
| `GET /api/events/categories` | Public | Fixed list of event categories. |
| `GET /api/events/:id` | Public for published events | Event, organizer name, seats and MongoDB details. A cancelled event is visible only to its owner or an admin. |
| `POST /api/events` | `ORGANIZER`, `ADMIN` | Create an event; `details` is optional. |
| `PUT /api/events/:id` | Owner or `ADMIN` | Update supplied event fields and optionally replace MongoDB details. |
| `PATCH /api/events/:id/cancel` | Owner or `ADMIN` | Set status to `CANCELLED`; does not change reservations. |
| `DELETE /api/events/:id` | Owner or `ADMIN` | Delete only if the event has no reservation rows. |
| `GET /api/events/mine` | `ORGANIZER` | List only the authenticated organizer's events. |

The static routes `/categories` and `/mine` are declared before `/:id`.
Reads and successful updates/cancellations/deletions return `200`; creation
returns `201`.

### Catalogue filters

`GET /api/events` accepts:

- `q`: trimmed string, at most 100 characters.
- `category`: `CONFERENCE`, `WORKSHOP`, `TRAINING`, `CULTURAL`, `SPORT`, or
  `CONCERT`.
- `city`: trimmed string, at most 60 characters.
- `date`: ISO date.
- `page`: integer at least 1; default `1`.
- `limit`: integer from 1 to 50; default `10`.

The response data is `{ items, total, page, limit }`. Search is restricted to
`PUBLISHED`, combines filters, uses parameterized values, and sorts by
`event_date ASC`.

### Event payloads

Creation requires `title`, `category`, `city`, `eventDate`, `price`, and
`capacity`. Their limits match the PostgreSQL columns: title 100 characters,
city 60 characters, price 0 through 999999.99, and capacity 1 through
2147483647. The database supplies the initial `PUBLISHED` status.

`details`, when present on create or update, must be a JSON object. No
`details` schema is defined in the shared event contract, so the field remains
optional and its nested properties are opaque to Events validation.

Example create body:

```json
{
  "title": "Event",
  "category": "CONFERENCE",
  "city": "Casablanca",
  "eventDate": "2027-03-15T10:00:00.000Z",
  "price": 100,
  "capacity": 50,
  "details": {
    "description": "Optional event information"
  }
}
```

`PUT /api/events/:id` accepts one or more of the same event fields and/or
`details`; omitted values remain unchanged.

The detail endpoint returns:

```json
{
  "success": true,
  "data": {
    "event": {
      "id": 1,
      "organizerId": 2,
      "organizerName": "Organizer",
      "title": "Event",
      "category": "CONFERENCE",
      "city": "Casablanca",
      "eventDate": "2027-03-15T10:00:00.000Z",
      "price": 100,
      "capacity": 50,
      "status": "PUBLISHED",
      "availableSeats": 45
    },
    "details": null
  }
}
```

Validation failures return `400` with invalid field names. Missing or
unavailable mock identity returns `401`; role or owner denial returns `403`;
missing (or publicly hidden cancelled) events return `404`; capacity conflicts
and deletion of an event with any reservation return `409`; database failures
return `500` through the existing Express error handler.

## Reservations contract and availability

The shared public event shape is defined in `docs/contracts.md`. Events keeps
the fields `id`, `organizerId`, `title`, `category`, `city`, `eventDate`,
`price`, `capacity`, `status`, and `availableSeats`; the detail endpoint also
includes `organizerName`.

`v_event_seats` exposes `event_id` and `reserved_seats`; it sums `quantity` for
`PENDING` and `CONFIRMED` reservations only. Events computes
`availableSeats = max(0, capacity - reservedSeats)`. The existing reservation
route locks the event row before booking, matching the capacity-update lock.
Deletion checks for any reservation row, regardless of reservation status.

Cancellation changes only the event status. `docs/event-rules.md` does not
define cancellation, refund, or status changes for existing reservations, so
Events deliberately leaves those rows untouched. Malak must confirm any
additional behavior before it is added.

The stable test event ID `1` is not modified by this module.

## Repository and service interfaces

`event.repository.js` exports:

- Existing catalogue and event functions: `search`, `findById`, `create`,
  `update`, `setStatus`, and `listByOrganizer`.
- Detail and transaction functions: `findByIdWithOrganizer`,
  `findByIdForUpdate`, `updateInTransaction`, `hasAnyReservations`, and
  `deleteInTransaction`.

`events.service.js` exports `listEvents`, `listCategories`, `getEventById`,
`listMyEvents`, `createEvent`, `updateEvent`, `cancelEvent`, and `deleteEvent`.

`availability.provider.js` exposes `getReservedSeats(eventId, queryable)` and
`getAvailableSeats(eventId, capacity, queryable)`. The optional queryable lets
capacity checks use the same PostgreSQL transaction client.

## MongoDB details

`event-details.provider.js` reuses one `MongoClient` and operates on
`event_details`. Documents have an `eventId` plus the supplied detail fields.
The provider accepts numeric IDs (and string IDs for values beyond JavaScript's
safe integer range), strips `_id` and `eventId` from the returned `details`,
and provides `getByEventId`, `createForEvent`, `replaceForEvent`,
`removeForEvent`, and `restoreForEvent`.
The provider lazily creates a unique index on `eventId`; the MongoDB application
role therefore needs `createIndex` permission. If existing duplicate values
prevent index creation, the provider surfaces the error and does not delete or
rewrite existing documents.

For reads, MongoDB failure is logged and the PostgreSQL event is still returned
with `details: null`. For writes, MongoDB errors are surfaced as server errors.
Creation rolls back its PostgreSQL transaction if the MongoDB insert fails.
Updates and deletes attempt a compensating MongoDB restore when PostgreSQL
fails. These are best-effort compensations, not a distributed transaction;
rollback and compensation failures are explicitly logged.

`MONGODB_URI` supplies connection/authentication settings, including
`authSource`; `MONGO_DB` selects the application database. In `.env.example`,
the URI database, `MONGO_DB`, and `authSource` are all `eventconnect`, matching
Compose's database setting. Compose initializes its bootstrap user in MongoDB
`admin`; the separate least-privilege application user for `eventconnect` must
be created/configured before application writes can use MongoDB. Never use or
publish bootstrap credentials in the application URI.

## Temporary auth and Aya hand-off

For protected Events routes, the temporary adapter reads `X-Mock-User` as a
user ID, loads an active row from `users`, and sets:

```js
req.user = { id, role };
```

The role is read from PostgreSQL, not trusted from a request header. Only the
existing roles `ORGANIZER` and `ADMIN` are used. The mock is disabled when
`NODE_ENV=production`.

The routes depend on the middleware exports
`authenticateMockUser`, `optionalMockUser`, and `requireMockRole`. During
I-INT01, Aya can replace their implementation (or provide a compatible
adapter) while preserving `req.user.id` and `req.user.role`. Optional identity
is needed for public event detail: published events remain public, while
cancelled events require the owner or an admin. Events also checks ownership
under the PostgreSQL row lock for writes.

No Auth/Aya files are changed by Events.

## Redis and Malak hand-off

No Redis client or I-BE07 cache implementation is present in the repository.
Events calls `eventsCacheProvider.invalidateEvents()` after each successful
write. The current provider only logs that invalidation is pending; it does
not claim or perform a Redis invalidation.

Malak should connect this single asynchronous method to the actual I-BE07
cache interface and key namespace. The Events service should not need to know
Redis keys, clients, or topology. Cache invalidation happens after the
PostgreSQL commit, so a later cache invalidation failure cannot roll back the
database write.

No Reservations/Malak files are changed by Events. The current Reservations
routes and the migration should also be reconciled by Malak where their
contracts differ (for example reservation `updated_at` and payment
`idempotency_key` references); Events does not alter those schemas.

## Safe targeted test

From `server/`, run
`node --test tests/events.validation.test.js`. This suite covers Joi input
validation and static route ordering and does not connect to PostgreSQL or
MongoDB.

## Integration responsibilities

| Member | Owns during integration |
| --- | --- |
| Inas / Events | Maintain the Events routes, SQL repository, event details provider, `event_details` shape and index, and the `eventsCacheProvider.invalidateEvents()` call site. |
| Malak / Reservations and I-BE07 | Confirm cancellation effects on existing reservations; connect the cache provider to the real I-BE07 API and key namespace; reconcile the Reservations routes with their migration contract. |
| Aya / Auth | Replace the temporary mock identity source with the real Auth middleware while preserving `req.user.id` and `req.user.role`, optional authentication for public event detail, and owner/admin authorization. |
