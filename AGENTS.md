Monorepo :

- `apps/mobile/` : app Expo. Lire `apps/mobile/AGENTS.md` avant d'y toucher, et lancer les commandes depuis ce dossier.
- `backend/` : API Spring Boot 4 (Java 21), PostgreSQL, migrations Flyway dans `src/main/resources/db/migration`
  (ne jamais modifier une migration déjà fusionnée : en ajouter une nouvelle). `./mvnw test` avant de rendre un changement.

Les règles de séries existent des deux côtés (`apps/mobile/src/lib/streaks.ts`, `habits.ts` et
`backend/.../stats/Streaks.java`) : un changement de règle se fait dans les deux, avec leurs tests.

CI GitHub Actions (`.github/workflows/ci.yml`) : typecheck, lint et tests de l'app mobile ;
typecheck et build du back-office et du site vitrine ; `./mvnw test` pour l'API.
