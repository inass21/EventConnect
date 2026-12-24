
# EventConnect - Event Contract

## 1. Objectif

Ce document définit la structure commune d'un événement.
Il est utilisé par le module Events et le module Booking.

## 2. Structure JSON d'un événement

```json
{
  "id": 1,
  "organizerId": 2,
  "title": "Formation en cybersécurité",
  "category": "TRAINING",
  "city": "Casablanca",
  "eventDate": "2027-03-15T10:00:00.000Z",
  "price": 0,
  "capacity": 100,
  "availableSeats": 75,
  "status": "PUBLISHED"
}
```

## 3. Description des champs

| Champ | Type | Description |
|---|---|---|
| id | Number | Identifiant unique |
| organizerId | Number | Identifiant de l'organisateur |
| title | String | Titre de l'événement |
| category | String | Catégorie |
| city | String | Ville |
| eventDate | Date ISO 8601 | Date de l'événement |
| price | Number | Prix |
| capacity | Number | Capacité totale |
| availableSeats | Number | Places disponibles |
| status | String | État de l'événement |

## 4. Catégories autorisées

- CONFERENCE
- WORKSHOP
- TRAINING
- CULTURAL
- SPORT
- CONCERT

## 5. Statuts autorisés

- PUBLISHED
- CANCELLED

## 6. Règles principales

- L'identifiant id doit être unique.
- Le prix doit être supérieur ou égal à zéro.
- La capacité doit être strictement positive.
- availableSeats doit être compris entre 0 et capacity.
- Un événement complet possède availableSeats = 0.
- Un événement annulé possède le statut CANCELLED.

## 7. Événement de référence

L'événement de test principal utilise :

id = 1

Il doit conserver les mêmes informations dans eventsMock.js et dans le seed SQL.

## 8. Compatibilité

Le module Events fournit les informations des événements.
Le module Booking utilise ces informations pour gérer les réservations.
Les deux modules doivent respecter exactement ce contrat.
