# Aflaha

App mobile (iOS puis Android) qui donne les heures et les plages de prière, et accompagne la personne
pour être régulière : à chaque prière, elle indique si elle a prié à l'heure, en retard ou pas du tout,
et l'app suit deux séries avec des paliers à atteindre.

Construite avec **Expo SDK 58** (React Native 0.88, Expo Router, TypeScript).

## Lancer l'app

```bash
cd apps/mobile
cp .env.example .env   # clés Supabase et adresse de l'API
npm install
npx expo start
```

Scanne le QR code avec l'app **Expo Go** sur ton iPhone (ou Android).

Autres commandes :

```bash
npm test            # tests de la logique (plages, séries)
npm run typecheck   # vérification TypeScript
npm run lint        # ESLint
```

## Mode Rendez-vous (expérimental)

Absent de l'app publiée. Il n'entre que dans un build fait avec `PRAYER_FOCUS=1`.
Voir [docs/prayer-focus](../../docs/prayer-focus/README.md).

## Ce que fait l'app

- **Heures et plages** calculées sur le téléphone à partir de la position (méthode Ligue islamique mondiale, Asr malékite).
  Sans autorisation de localisation, l'app utilise Dakar.
  - Fadjr : du Fadjr au lever du soleil
  - Tisbar : de Tisbar à Takussan
  - Takussan : de Takussan au coucher du soleil
  - Timis : de Timis à Guéwé
  - Guéwé : de Guéwé au Fadjr du lendemain
- **Notifications** locales à l'entrée de chaque prière, programmées pour les 7 prochains jours.
- **Suivi** : pendant la plage, bouton « J'ai prié ». Une fois la plage passée : « À l'heure », « En retard » ou « Pas prié ».
  On peut revenir jusqu'à 7 jours en arrière pour corriger un oubli.
  À l’ouverture, l’app demande si la personne est un homme ou une femme. Pour une femme, chaque prière peut
  aussi être marquée « Dispensée », ou toute la journée d’un coup. Une dispense n’est pas un échec : la série
  est en pause, sans être cassée ni allongée.
- **Deux séries** :
  - **5/5** : les 5 prières faites (à l'heure ou en retard). Une prière manquée la remet à zéro, sauf jour de grâce.
  - **Régularité** : les 5 prières dans leur temps. Elle repart de zéro si une prière manque ou si 2 prières
    d'une même journée sont faites en retard (réglable avec `LATE_LIMIT_PER_DAY` dans `src/lib/streaks.ts`).
- **Jour de grâce** : le premier jour raté de chaque semaine (du lundi au dimanche) met la série en pause au lieu de
  la casser. Il ne compte pas dans la série et ne s'applique pas aux Trésors. Rien n'est enregistré : une prière
  rattrapée rend la grâce. L'app ne l'annonce que le lendemain, jamais avant. Même règle dans `Streaks.java`.
- **Résumé du soir** (`/soir`) : la journée, la série et le lendemain. Notification une heure après l'entrée de
  Guéwé, réglable dans Réglages › Rappels.
- **Widgets** (iOS et Android) :
  - **Prière en cours** : sa plage, le temps qu'il reste et la prière suivante.
  - **Les 5 prières** : les heures du jour, avec la prière en cours et sa plage.
  - **Jeûne et Ramadan** : fin du suhur et rupture les jours de jeûne, prochain jeûne prévu, jours avant Ramadan.
  - Les trois existent aussi pour l'écran verrouillé : sur iPhone, et sur les Android dont la marque l'a activé.
- **Paliers** : 3, 5, 7, 15, 30, 45, 90, 180 puis 365 jours (`GOALS` dans `src/lib/streaks.ts`).

Le suivi Mixpanel est optionnel : `EXPO_PUBLIC_MIXPANEL_TOKEN` dans `.env`, projet en région Europe
(`https://api-eu.mixpanel.com`). Sans jeton, l'app ne contacte pas Mixpanel. On identifie le compte avec
l'identifiant Supabase, sans e-mail, position GPS ni notes de khushu.

Sur Expo web, le navigateur passe par `/t` sur le serveur local, puis ce serveur relaie vers Mixpanel.
Sinon Brave et les bloqueurs empêchent la lecture des feature flags.

Deux feature flags Mixpanel ouvrent des onglets, fermés tant que le flag est absent ou désactivé :

- `fasting tracker` : onglet Jeûne. Calendrier, série, et plan hors Ramadan (jours de la semaine, ou un nombre de jours d’affilée ou un jour sur deux).
- `Ramadan tracker` : onglet Ramadan. Calendrier, série, et jours restants. Les jours de Ramadan ne se configurent pas.

La clé peut aussi s'écrire `fasting-tracker` ou `ramadan-tracker`. Le repli est fermé si Mixpanel ne répond pas.

Trois autres flags affichent ou masquent un bouton de connexion. S'ils sont absents, ou si Mixpanel ne répond pas, le bouton reste visible :

- `google_auth_provider`
- `apple_auth_provider`
- `facebook_auth_provider`

Dans Mixpanel, trois lectures suffisent pour voir l'usage et le churn :

- **Entonnoir** : `App Opened` → `Screen Viewed` (`connexion`) → `Sign In Started` → `Signed In` → `Onboarding Completed` → `Prayer Logged`. Chaque marche qui chute est un endroit où les gens partent.
- **Rétention** : revenir sur `App Opened` ou `Prayer Logged`, jour après jour. Ceux qui cochent une prière puis s'arrêtent sont le churn d'usage ; ceux qui s'arrêtent à la connexion sont le churn d'arrivée.
- **Insights** : `Screen Viewed` groupé par `screen` pour les pages, puis les événements métier (`Prayer Logged`, `Reflection Saved`, `Khushu Tracking Enabled`, `Mosque Tracking Enabled`, `Challenge Started`, `Reminder Setting Changed`, `Fast Logged`, `Ramadan Fast Logged`…) pour les fonctions. `Screen Left` donne le temps passé. `Regularite Tab Viewed` sépare Séries, Khushu et Mosquée.

La connexion (Apple, Google ou Facebook via Supabase Auth) est obligatoire. Avec `EXPO_PUBLIC_API_URL` renseigné,
tout passe aussi par l'API du dossier `backend/` : chaque coche, bilan ou réglage part au serveur, et attend
dans une file sur le téléphone s'il n'y a pas de réseau (`src/state/sync.ts`). À la première connexion, ce qui
avait déjà été saisi sur le téléphone est versé dans le compte.

## Organisation du code

```
src/app/          routes Expo Router (un fichier = un onglet)
src/pages/        écrans : La Prière, Régularité, Mes trésors, coffret, cadeau, lecture
src/components/   en-tête, liste des prières, carte de série
src/lib/          logique pure et testée : dates, plages de prière, séries
src/widgets/      dessin des widgets iOS
modules/          module Android des widgets
src/state/        état de l'app, stockage, notifications, synchronisation avec l'API
assets/fonts/     Anton, Questrial et les icônes islamiques Fontello
```

Les dossiers `ios/` et `android/` ne sont plus versionnés : Expo les génère à partir de `app.json`.

## Widgets

Un widget ne fait pas tourner l'app. `src/lib/widgetTimeline.ts` prépare 7 jours de contenu, un moment par entrée ou
fin de prière, et `src/components/WidgetBridge.tsx` l'envoie à chaque ouverture de l'app et à chaque changement de
position, de noms ou de plan de jeûne. Après 7 jours sans ouvrir l'app, le widget demande de l'ouvrir.

- **iOS** : `expo-widgets`, dessin dans `src/widgets/AflahaWidgets.tsx`, réglages dans `app.json`.
- **Android** : module local `modules/aflaha-widgets` (Kotlin). `expo-widgets` n'y sait pas changer de contenu à une
  heure prévue, d'où ce module, et il est exclu de la compilation Android dans `package.json`. À partir d'Android 12,
  le changement peut arriver jusqu'à 10 minutes après l'heure si le téléphone n'autorise pas les alarmes exactes.
- **Écran verrouillé** : sur iPhone, ce sont les formats `accessory…` d'`app.json` ; iOS impose la couleur. Sur
  Android, `widgetCategory` contient `keyguard`, mais seuls certains téléphones (Android 16 QPR1 et plus, selon la
  marque) proposent des widgets à cet endroit.

Les widgets n'existent pas dans Expo Go : il faut un build (`npx eas-cli@latest build --profile development`).

## Publier

Toutes les commandes se lancent depuis `apps/mobile`. Pour un build, mettre `EXPO_PUBLIC_API_URL`, les clés
Supabase et `EXPO_PUBLIC_MIXPANEL_TOKEN` dans les variables d'environnement EAS (`npx eas-cli@latest env:create`).

1. Créer un compte sur [expo.dev](https://expo.dev), puis `npx eas-cli@latest login`.
2. iOS : il faut un compte Apple Developer. `npx eas-cli@latest build --platform ios --profile production`,
   puis `npx eas-cli@latest submit --platform ios` pour l'envoyer sur TestFlight.
3. Android : `npx eas-cli@latest build --platform android --profile production`, puis
   `npx eas-cli@latest submit --platform android` (compte Google Play Console nécessaire).

Identifiant de l'app : `app.aflaha` (iOS et Android), modifiable dans `app.json` avant la première publication.
