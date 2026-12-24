
-- 002_events.sql
-- Responsable : Inas

BEGIN;

CREATE TABLE events (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    organizer_id BIGINT NOT NULL
        REFERENCES users(id),

    title VARCHAR(100) NOT NULL,

    category VARCHAR(20) NOT NULL
        CHECK (category IN (
            'CONFERENCE',
            'WORKSHOP',
            'TRAINING',
            'CULTURAL',
            'SPORT',
            'CONCERT'
        )),

    city VARCHAR(60) NOT NULL,

    event_date TIMESTAMPTZ NOT NULL,

    price NUMERIC(8,2) NOT NULL DEFAULT 0
        CHECK (price >= 0),

    capacity INT NOT NULL
        CHECK (capacity > 0),

    status VARCHAR(10) NOT NULL DEFAULT 'PUBLISHED'
        CHECK (status IN ('PUBLISHED', 'CANCELLED')),

    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),

    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX ix_events_city ON events(city);
CREATE INDEX ix_events_date ON events(event_date);
CREATE INDEX ix_events_cat ON events(category);
CREATE INDEX ix_events_org ON events(organizer_id);
CREATE INDEX ix_events_status ON events(status);

COMMIT;
