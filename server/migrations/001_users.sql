
-- 001_users.sql
-- Responsable : Aya

BEGIN;

CREATE TABLE users (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR(80) NOT NULL,
    email VARCHAR(160) NOT NULL,
    password_hash VARCHAR(72) NOT NULL,
    role VARCHAR(10) NOT NULL DEFAULT 'PARTICIPANT'
        CHECK (role IN ('PARTICIPANT', 'ORGANIZER', 'ADMIN')),
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX ux_users_email
ON users (lower(email));

COMMIT;
