
-- 003_bookings.sql
-- Responsable : Malak

BEGIN;

CREATE TABLE reservations (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    participant_id BIGINT NOT NULL
        REFERENCES users(id),

    event_id BIGINT NOT NULL
        REFERENCES events(id),

    quantity SMALLINT NOT NULL
        CHECK (quantity BETWEEN 1 AND 5),

    unit_price NUMERIC(8,2) NOT NULL
        CHECK (unit_price >= 0),

    total_amount NUMERIC(10,2) NOT NULL
        CHECK (total_amount >= 0),

    currency CHAR(3) NOT NULL,

    status VARCHAR(10) NOT NULL
        CHECK (status IN (
            'PENDING',
            'CONFIRMED',
            'CANCELLED',
            'EXPIRED'
        )),

    confirmation_code VARCHAR(12) NOT NULL UNIQUE,

    expires_at TIMESTAMPTZ,

    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),

    cancelled_at TIMESTAMPTZ
);

CREATE UNIQUE INDEX ux_res_active
ON reservations(participant_id, event_id)
WHERE status IN ('PENDING', 'CONFIRMED');

CREATE INDEX ix_res_event
ON reservations(event_id, status);


CREATE TABLE payments (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    reservation_id BIGINT NOT NULL
        REFERENCES reservations(id),

    provider VARCHAR(20) NOT NULL,

    provider_reference VARCHAR(120) NOT NULL UNIQUE,

    amount NUMERIC(10,2) NOT NULL,

    currency CHAR(3) NOT NULL,

    status VARCHAR(10) NOT NULL
        CHECK (status IN (
            'PENDING',
            'PAID',
            'FAILED',
            'REFUNDED'
        )),

    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),

    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);


CREATE TABLE webhook_events (
    provider_event_id VARCHAR(120) PRIMARY KEY,
    received_at TIMESTAMPTZ NOT NULL DEFAULT now()
);


CREATE VIEW v_event_seats AS
SELECT
    event_id,
    SUM(quantity) AS reserved_seats
FROM reservations
WHERE status IN ('PENDING', 'CONFIRMED')
GROUP BY event_id;

COMMIT;
