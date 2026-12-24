# EventConnect – Event Rules

**Version : 1.0**

## 1. Objectif

Ce document définit les règles de gestion des événements concernant la disponibilité, la capacité et l'annulation.

Ces règles sont utilisées par le module Events et le module Booking.

## 2. Règles de capacité

- La capacité totale (`capacity`) doit être strictement supérieure à zéro.
- Le nombre de places disponibles (`availableSeats`) doit être supérieur ou égal à zéro.
- Le nombre de places disponibles ne doit jamais dépasser la capacité totale.
- Un événement est considéré comme complet lorsque `availableSeats = 0`.
- Un événement complet conserve le statut `PUBLISHED`.

## 3. Règles de disponibilité

- Un événement est disponible à la réservation lorsque son statut est `PUBLISHED` et que `availableSeats > 0`.
- Un événement complet ne peut plus recevoir de nouvelles réservations.
- Un événement annulé ne peut plus recevoir de nouvelles réservations.
- Le nombre de places disponibles doit être mis à jour après chaque réservation confirmée.

## 4. Règles de prix

- Le prix doit être supérieur ou égal à zéro.
- Un événement gratuit possède `price = 0`.
- Un événement payant possède `price > 0`.

## 5. Règles d'annulation

- Un événement peut avoir le statut `CANCELLED`.
- Un événement annulé n'est plus disponible à la réservation.
- L'annulation ne doit pas supprimer les informations de l'événement.
- Le statut `CANCELLED` doit être conservé dans les données.

## 6. Réponses en cas d'erreur

- Si un événement existe, le système retourne ses informations.
- Si un événement n'existe pas, le système retourne une réponse HTTP `404 Not Found`.
- Si un événement est complet ou annulé, le système refuse une nouvelle réservation.

## 7. Exemples

### Événement disponible

```json
{
  "id": 1,
  "capacity": 100,
  "availableSeats": 75,
  "status": "PUBLISHED"
}
```

Résultat : réservation autorisée sous réserve des autres validations.

### Événement complet

```json
{
  "id": 3,
  "capacity": 50,
  "availableSeats": 0,
  "status": "PUBLISHED"
}
```

Résultat : réservation refusée.

### Événement annulé

```json
{
  "id": 9,
  "capacity": 80,
  "availableSeats": 80,
  "status": "CANCELLED"
}
```

Résultat : réservation refusée.

---

**Projet : EventConnect**

**Module : Gestion des événements**
