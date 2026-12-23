# API EventConnect

API Express du module Malak (réservations et paiements). Voir le README racine pour les prérequis, la configuration PostgreSQL et les limites d'intégration.

Routes livrées : `POST /api/reservations`, `GET /api/reservations/me`, `GET /api/reservations/:id`, `PATCH /api/reservations/:id/cancel`, `GET /api/organizer/events/:id/reservations`, `POST /api/payments/checkout` et `POST /api/payments/webhook`.
