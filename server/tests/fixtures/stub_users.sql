
-- stub_users.sql
-- Utilisateur fictif pour les tests uniquement

BEGIN;

-- Table minimale pour les tests isolés
CREATE TABLE users (
    id BIGINT PRIMARY KEY
);

-- Organisateur de test
INSERT INTO users (id)
VALUES (1), (2), (3);

COMMIT;
