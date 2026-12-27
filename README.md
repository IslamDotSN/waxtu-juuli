# Aflaha

Monorepo de l'app Aflaha : l'app mobile et l'API qui garde les données de chaque compte.

```
apps/mobile/   app Expo (iOS, Android) : voir apps/mobile/README.md
apps/admin/    back-office des Trésors de la réussite
apps/landing/  site vitrine (Next.js statique) : voir apps/landing/README.md
backend/       API Java 21, Spring Boot 4, Flyway, PostgreSQL
```

## Comment les deux parlent

1. La personne se connecte dans l'app avec Apple, Google ou Facebook via **Supabase Auth**.
2. L'app envoie chaque appel à l'API avec le jeton Supabase (`Authorization: Bearer …`).
3. L'API vérifie la signature du jeton (clés publiques du projet Supabase), son émetteur, son expiration
   et qu'il s'agit bien d'un utilisateur connecté. Chaque compte ne voit que ses propres données.
4. Séries, statuts des prières, bilans de khushu, réglages et position sont gardés dans PostgreSQL.
   Sans réseau, l'app continue de marcher et envoie les changements plus tard.

## API

Toutes les routes demandent un jeton, sauf `GET /actuator/health`.

| Méthode | Route | Rôle |
| --- | --- | --- |
| GET | `/api/state` | Tout le compte : `log`, `reflections`, `settings`, `place` |
| POST | `/api/state/import` | Verse les données du téléphone dans le compte, sans rien écraser |
| PUT / DELETE | `/api/prayer-logs/{jour}/{prière}` | Statut d'une prière : `{"status":"on_time" \| "late" \| "missed" \| "excused"}` |
| PUT / DELETE | `/api/reflections/{jour}/{prière}` | Bilan : `{"place":"mosque","khushu":{"start":4,"middle":3,"end":5}}` ou `"khushu":"unsure"` |
| GET / PUT | `/api/settings` | Réglages de l'app (objet JSON) |
| PUT | `/api/place` | `{"latitude":14.69,"longitude":-17.44,"city":"Dakar"}` |
| GET | `/api/stats?today=AAAA-MM-JJ` | Séries 5/5 et régularité, meilleures séries, paliers, série de bilans, objectif mosquée |
| GET / DELETE | `/api/me` | Le compte (`role` = `user` ou `admin`) ; DELETE efface toutes ses données |
| GET | `/api/treasures?today=` | Collection personnelle, progression du cycle, cadeaux non ouverts |
| GET | `/api/treasures/chests/{id}` | Un coffret déjà découvert |
| POST | `/api/treasures/gifts/{id}/open` | Ouvre un cadeau déjà attribué |
| GET | `/api/treasures/gifts/{id}` | Lecture d’un cadeau ouvert |
| PUT | `/api/treasures/gifts/{id}/favorite` | `{"favorite":true}` |
| GET/POST/PUT/DELETE | `/api/admin/**` | Catalogue, attributions, configuration ; réservé au rôle `admin` |

`{jour}` est au format `AAAA-MM-JJ` (jour du téléphone) et `{prière}` vaut `fadjr`, `tisbar`, `takussan`, `timis` ou `guewe`.

## Lancer en local

```bash
docker compose up --build     # Postgres + API sur http://localhost:7812
```

L'API vérifie les jetons Supabase (`SUPABASE_URL` et, si le projet signe encore en HS256, `SUPABASE_JWT_SECRET`
ou `JWT_SECRET` dans `.env`). `GET /actuator/health` reste public ; les routes `/api` demandent un jeton.
En local, les données restent dans le Postgres de `docker-compose.yml`.

Sans Docker : un PostgreSQL local avec une base `aflaha` (utilisateur et mot de passe `aflaha`), puis

```bash
cd backend
SUPABASE_AUTH_REQUIRED=false ./mvnw spring-boot:run
# ou, avec Supabase :
# SUPABASE_URL=https://xxxx.supabase.co ./mvnw spring-boot:run
```

Puis dans `apps/mobile/.env` : `EXPO_PUBLIC_API_URL=http://<IP de l'ordinateur>:7812` et `npx expo start`.
La connexion Supabase est obligatoire pour entrer dans l'app.

Tests de l'API (lancent un vrai PostgreSQL, sans Docker) : `cd backend && ./mvnw test`.

## Intégration continue

GitHub Actions lance, sur chaque pull request et chaque push sur `master` :

- app mobile : `npm run typecheck`, `npm run lint`, `npm test`
- back-office : `npm run typecheck`, `npm run build`
- site vitrine : `npm run typecheck`, `npm test`, `npm run build`
- API : `./mvnw test`

Le typecheck mobile bloque les erreurs TypeScript que Metro et EAS laissent encore passer au moment du bundle.

## Déployer l'API

En production, utiliser `docker-compose.prod.yml` : il lance seulement l'API et se branche sur une base PostgreSQL déjà en place.
`docker-compose.yml` reste le fichier local (Postgres Docker + API sur le port 7812).

Sur Dokploy : Compose Path `./docker-compose.prod.yml`, domaine vers le service `api`, port `8080`.

Le Postgres auto-hébergé n'expose pas `5432` sur Internet. L'API rejoint le réseau Docker de Supabase
(`SUPABASE_DOCKER_NETWORK`) et se connecte au conteneur de la base, par exemple `islamic-apps-supabase-ulq6tc-db-1:5432`.
Flyway a besoin de cette connexion directe, pas du pooler en mode transaction.

L'image se construit avec `backend/Dockerfile` (n'importe quel hébergeur de conteneurs : Render, Railway, Fly.io, Cloud Run…)
et a besoin d'une base PostgreSQL. Flyway crée les tables au démarrage.

| Variable | Valeur |
| --- | --- |
| `SUPABASE_DOCKER_NETWORK` | `islamic-apps-supabase-ulq6tc_default` |
| `DB_URL` | `jdbc:postgresql://islamic-apps-supabase-ulq6tc-db-1:5432/postgres` (nom du conteneur Docker, pas le domaine public) |
| `DB_USER`, `DB_PASSWORD` | identifiants Postgres, en général `postgres` |
| `SUPABASE_URL` | `https://xxxx.supabase.co` |
| `SUPABASE_JWT_SECRET` | seulement pour un ancien projet Supabase qui signe encore en HS256 |
| `SUPABASE_SERVICE_ROLE_KEY` | facultatif : suppression de compte et upload des illustrations. Jamais dans Expo ni dans le navigateur |
| `PORT` | fourni par l'hébergeur, 8080 par défaut |
| `CORS_ALLOWED_ORIGINS` | origine du back-office |
| `ADMIN_EMAILS`, `ADMIN_USER_IDS` | premier administrateur |

Contrôle de santé : `GET /actuator/health`.

Les Trésors de la réussite (attribution, premier administrateur, back-office) sont décrits dans `TRESORS.md`.
