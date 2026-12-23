# Local database infrastructure

Docker Compose starts one local development instance of PostgreSQL, MongoDB, and Redis. Each service has its own named persistent volume and shares the `eventconnect_data` bridge network. The image tags are pinned to major/minor versions so the team can use the same baseline.

## Requirements

- Docker Desktop with the Compose v2 plugin, running.
- Ports `5432`, `27017`, and `6379` free on the host.

## Start

Run these commands from the repository root in PowerShell:

```powershell
Copy-Item .env.example .env
docker compose config
docker compose up -d
docker compose ps
```

The values in `.env` are local placeholders for development. Replace them with private values if needed; `.env` is ignored by Git. Do not send real passwords in chat or commit `.env`.

## Readiness and connection checks

`docker compose ps` should show all three services as `healthy`. If a service is not healthy, inspect its logs:

```powershell
docker compose logs postgres
docker compose logs mongodb
docker compose logs redis
```

Run authenticated ping/query checks from inside each container:

```powershell
docker compose exec postgres sh -lc 'pg_isready -U "$POSTGRES_USER" -d "$POSTGRES_DB" && psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "SELECT 1"'
docker compose exec mongodb sh -lc 'mongosh --quiet --username "$MONGO_INITDB_ROOT_USERNAME" --password "$MONGO_INITDB_ROOT_PASSWORD" --authenticationDatabase admin --eval "db.adminCommand(\"ping\")"'
docker compose exec redis sh -lc 'REDISCLI_AUTH="$REDIS_PASSWORD" redis-cli PING'
```

Expected responses include PostgreSQL accepting connections / a `1` result, MongoDB `{ ok: 1 }`, and Redis `PONG`.

Host connection settings:

| Service | Host port | Host URI / database |
| --- | ---: | --- |
| PostgreSQL | `5432` | `DATABASE_URL` in `.env`, database `eventconnect` (app role to be created by Aya) |
| MongoDB | `27017` | `MONGODB_URI` in `.env`, database `eventconnect` (app user to be created by Inas) |
| Redis | `6379` | `REDIS_URL` in `.env` |

Other Compose services should use the service DNS names `postgres`, `mongodb`, and `redis`, not `localhost`, and the internal ports `5432`, `27017`, and `6379`.

## Stop and reset

Stop containers while preserving database data:

```powershell
docker compose down
```

To delete all local database data as well, use this destructive command only when you intentionally want a clean reset:

```powershell
docker compose down -v
```

## Team ownership and boundaries

- **Aya:** PostgreSQL security, runtime roles, and least-privilege access. `POSTGRES_USER` is only the local bootstrap account created by the official image; application code should use a dedicated runtime role created by Aya.
- **Inas:** MongoDB event details, indexes, aggregation, app-specific MongoDB RBAC, and Replica Set. Compose currently starts a single MongoDB node; it does not initialize a Replica Set or define event collections.
- **Malak:** Redis ACL, replication, Sentinel, PostgreSQL replication, and this shared Compose infrastructure. Compose currently starts a single authenticated Redis node; it does not define ACL users, replicas, or Sentinel before the team validates the topology.

The root/bootstrap MongoDB and PostgreSQL credentials are for local initialization and the documented connectivity checks only. `DATABASE_URL` and `MONGODB_URI` use separate application credentials that Aya and Inas still need to create with least privilege. Initialization variables in `.env` are applied only when the corresponding named data volume is empty; changing them does not rotate credentials in an existing volume.
