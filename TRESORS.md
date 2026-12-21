# Les Trésors de la réussite

Fonctionnalité d’Aflaha : après trois journées où les cinq prières sont faites à l’heure, le serveur attribue un cadeau tiré d’un coffret encore caché. L’utilisateur ne voit que sa collection.

## Attribution

1. Une journée compte si les cinq prières (`fadjr`, `tisbar`, `takussan`, `timis`, `guewe`) sont `on_time`.
2. `late` ou `missed` cassent le cycle en cours. Les cadeaux déjà acquis restent.
3. `excused` (dispense) met le jour de côté : il ne compte pas et ne casse pas le cycle. Le statut n’est proposé qu’aux femmes.
4. Les cycles ne se chevauchent pas. Trois jours validés ferment un cycle ; le jour suivant ouvre le suivant.
5. Le tirage est fait uniquement par l’API, de façon pondérée, idempotente, et sans jamais redonner le même cadeau.
6. Le premier cadeau révèle le coffret. Les autres emplacements restent verrouillés, sans titre ni contenu.
7. Si la distribution est suspendue, ou s’il n’y a plus de cadeau éligible, le cycle validé reste en attente et sera traité plus tard.
8. Dès la première attribution, la composition du coffret est figée.
9. `award_batch_limit` borne la reprise : à chaque chargement, un compte ne reçoit que ce quota. `null` (ou `0` depuis le back-office) = pas de limite. Les cycles restants restent `awaiting_award`. Une suspension n’efface pas ces cycles.

Le téléphone peut afficher une progression locale, mais le cadeau vient toujours de `GET /api/treasures?today=AAAA-MM-JJ`. L’en-tête `X-Aflaha-Today` sert aussi lors de l’enregistrement d’une prière.

Le flag Mixpanel `treasure_enable` ouvre ou ferme les trésors dans l’app, comme `fasting tracker` et `Ramadan tracker`. Fermé par défaut : la carte, la collection et les écrans de cadeau restent masqués tant que Mixpanel n’a pas activé le flag. Les coffrets et cadeaux déjà acquis restent en base.

## États d’un cadeau

| État | Conditions | Ce que l’API renvoie |
| --- | --- | --- |
| `LOCKED` | cadeau du coffret pas encore attribué | `id`, ordre, `locked: true`. Aucun titre ni contenu. |
| `UNOPENED` | attribué, `opened_at` vide | `id`, `opened: false`. Pas de titre. |
| `OPENED` | `opened_at` renseigné, `read_at` vide | titre, type, blocs, illustration, champs hérités `content` / `arabicContent` / `translation`. |
| `READ` | `read_at` renseigné | comme `OPENED`, avec `read: true`. |

`POST /api/treasures/gifts/{id}/open` reste idempotent et ne révèle le titre qu’après ouverture.

`POST /api/treasures/gifts/{id}/read` exige un cadeau déjà ouvert et pose `read_at` une seule fois.

Les cadeaux déjà ouverts avant V4 restent lisibles. Leur `read_at` reste vide jusqu’à « Terminer la lecture ».

## Apparence et lecture

La migration `V4__treasure_appearance.sql` ajoute, sans rien supprimer :

- coffret : couleurs HEX, `closed_image_path`, `opened_image_path`, `completed_image_path`, `background_image_path`. `cover_image_url` est recopié vers `closed_image_path` s’il était vide, et reste renvoyé pour l’ancien contrat.
- cadeau : `excerpt`, `content_blocks`, `illustration_path`, `source_verified`. Les cadeaux déjà saisis deviennent un bloc (`paragraph`, ou `quran_verse` / `hadith` / `dua` selon le type) à partir du texte existant.
- `user_treasure_gift.read_at`.
- `treasure_settings.award_batch_limit`.

Types de blocs : `heading`, `paragraph`, `quran_verse`, `hadith`, `dua`, `reflection`, `practical_action`, `image`. Un type inconnu est refusé. Publier un verset, un hadith ou une invocation exige `source_verified` et une source.

Si un écran appelle encore `content` ou `coverImageUrl`, l’API les remplit à partir des blocs et de `closed_image_path`.

Quand l’API ne fournit pas d’URL, l’app utilise les assets locaux `coffret-ferme.png` et `coffret-ouvert.png`.

## Illustrations

`POST /api/admin/uploads` accepte un PNG ou un WebP de 2 Mo au plus. L’API écrit dans le bucket Supabase `TREASURES_BUCKET` (défaut `treasures`) avec `SUPABASE_SERVICE_ROLE_KEY`. Cette clé ne va jamais dans Expo ni dans le navigateur. Les chemins sont stockés ; l’API renvoie des URLs lisibles.

Sans `SUPABASE_URL` ou sans clé `service_role`, l’upload est refusé avec un message clair. Aucun stockage de substitution n’est inventé.

Créer le bucket `treasures` dans le tableau de bord Storage avant le premier import.

## Premier administrateur

Le rôle est stocké dans `app_user.role`. Personne ne peut se promouvoir soi-même.

1. Utiliser le même compte que dans l’app (Google, Facebook ou Apple). Un mot de passe n’est pas nécessaire.
2. Mettre cet e-mail dans `ADMIN_EMAILS`, ou l’identifiant Supabase (`sub`) dans `ADMIN_USER_IDS`.
3. Dans Supabase Auth, autoriser l’URL de retour du back-office, par exemple `http://localhost:3000/auth/callback`.
4. Redémarrer l’API, ou simplement se connecter une première fois : la promotion se fait alors au premier appel authentifié.
5. Ouvrir le back-office et se connecter avec Google, Facebook ou Apple.

Ne jamais placer la clé `service_role` dans Expo ni dans le navigateur.

## Variables d’environnement

API (`backend/`, ou `.env` à la racine pour Docker) :

| Variable | Rôle |
| --- | --- |
| `SUPABASE_URL` | Projet Supabase, pour vérifier les jetons |
| `SUPABASE_JWT_SECRET` | Seulement si le projet signe encore en HS256 |
| `SUPABASE_SERVICE_ROLE_KEY` | Upload Storage et suppression de compte. Serveur uniquement |
| `TREASURES_BUCKET` | Bucket des illustrations, défaut `treasures` |
| `CORS_ALLOWED_ORIGINS` | Origine du back-office, par exemple `http://localhost:3000` |
| `ADMIN_EMAILS` | E-mails du premier administrateur, séparés par des virgules |
| `ADMIN_USER_IDS` | Identifiants Supabase du premier administrateur |

Back-office (`apps/admin/.env.local`) :

| Variable | Rôle |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Même projet que l’app mobile |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Clé publique uniquement |
| `NEXT_PUBLIC_API_URL` | API Aflaha, par exemple `http://localhost:7812` |

## Lancer en local

```bash
docker compose up --build          # Postgres + API, migrations Flyway V2 à V4 comprises
cd apps/admin
cp .env.example .env.local         # puis remplir les clés publiques
npm install
npm run dev                        # http://localhost:3000
```

Contenus de développement, clairement marqués `[TEST]` :

```bash
docker compose exec -T db psql -U aflaha -d aflaha < backend/dev/seed-treasures-test.sql
```

Collection de démonstration pour `katakeynii@gmail.com` : quatre coffrets découverts, avec 2, 1, 2 et 3 cadeaux, dont un encore à ouvrir.

```bash
docker compose exec -T db psql -U aflaha -d aflaha < backend/dev/seed-treasures-user-demo.sql
```

Ne pas inventer de hadiths ni de références pour la production.

## Déploiement

- API : `docker-compose.prod.yml` (service `api`, port 8080), image `backend/Dockerfile`, PostgreSQL joint par le réseau Docker interne, Flyway au démarrage. Ajouter `CORS_ALLOWED_ORIGINS` avec l’URL publique du back-office.
- Back-office : `apps/admin`, `npm run build` puis `npm start`, ou tout hébergeur Next.js. Uniquement les variables `NEXT_PUBLIC_*`.
- App mobile : `EXPO_PUBLIC_API_URL` pointe vers l’API. Les types de `apps/mobile/src/lib/treasures.ts` suivent le contrat V4 ; les quatre écrans restent mis à jour à part.

## Décisions et limites

- Les données métier sont dans l’API Spring / PostgreSQL. Supabase sert à l’authentification et au Storage des illustrations. Il n’y a pas de RLS Supabase sur ces tables : l’API filtre le catalogue, les cadeaux verrouillés et le rôle.
- Le back-office parle à l’API, pas directement à la base.
- L’interface d’administration utilise Next.js et Tailwind, sans shadcn/ui. Un coffret s’édite en cinq onglets : Informations, Apparence, Cadeaux, Distribution, Complétion.
- L’ordre pédagogique se règle par glisser-déposer. Il n’influence pas le tirage.
- Pas de versions de coffret : un coffret déjà attribué ne peut plus changer de composition.
- L’internationalisation des contenus n’est pas encore séparée par langue ; l’identité du coffret et du cadeau reste indépendante du texte affiché.
- Le back-office se connecte avec Google, Facebook ou Apple, comme l’app. L’e-mail / mot de passe reste disponible si le compte en a un.
