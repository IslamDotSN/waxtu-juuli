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
- **Deux séries** :
  - **5/5** : les 5 prières faites (à l'heure ou en retard). Une prière manquée la remet à zéro.
  - **Régularité** : les 5 prières dans leur temps. Elle repart de zéro si une prière manque ou si 2 prières
    d'une même journée sont faites en retard (réglable avec `LATE_LIMIT_PER_DAY` dans `src/lib/streaks.ts`).
- **Paliers** : 3, 5, 7, 15, 30, 45, 90, 180 puis 365 jours (`GOALS` dans `src/lib/streaks.ts`).

Sans compte, les données restent sur le téléphone (AsyncStorage). Avec un compte (Apple, Google ou Facebook
via Supabase Auth) et `EXPO_PUBLIC_API_URL` renseigné, tout passe aussi par l'API du dossier `backend/` :
chaque coche, bilan ou réglage part au serveur, et attend dans une file sur le téléphone s'il n'y a pas de réseau
(`src/state/sync.ts`). À la première connexion, ce qui avait été saisi sans compte est versé dans le compte.

## Organisation du code

```
src/app/          routes Expo Router (un fichier = un onglet)
src/pages/        écrans : La Prière, Régularité, Les Chartes, Al Juma, Conférences
src/components/   en-tête, liste des prières, carte de série
src/lib/          logique pure et testée : dates, plages de prière, séries
src/state/        état de l'app, stockage, notifications, synchronisation avec l'API
assets/fonts/     Anton, Questrial et les icônes islamiques Fontello
```

Les dossiers `ios/` et `android/` ne sont plus versionnés : Expo les génère à partir de `app.json`.

## Publier

Toutes les commandes se lancent depuis `apps/mobile`. Pour un build, mettre `EXPO_PUBLIC_API_URL` et les clés
Supabase dans les variables d'environnement EAS (`npx eas-cli@latest env:create`).

1. Créer un compte sur [expo.dev](https://expo.dev), puis `npx eas-cli@latest login`.
2. iOS : il faut un compte Apple Developer. `npx eas-cli@latest build --platform ios --profile production`,
   puis `npx eas-cli@latest submit --platform ios` pour l'envoyer sur TestFlight.
3. Android : `npx eas-cli@latest build --platform android --profile production`, puis
   `npx eas-cli@latest submit --platform android` (compte Google Play Console nécessaire).

Identifiant de l'app : `app.aflaha` (iOS et Android), modifiable dans `app.json` avant la première publication.
