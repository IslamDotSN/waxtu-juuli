# Site d'Aflaha

Page vitrine statique, en français et en anglais, qui mène au téléchargement de l'app.
Next.js (export statique), Tailwind CSS, next-intl, Lucide, Mixpanel. Ni backend ni base de données.

```bash
npm install
npm run dev         # http://localhost:3100
npm test            # tests
npm run typecheck
npm run build       # site prêt à héberger dans out/
npm run preview     # sert out/ en local
```

Les pages `/fr/confidentialite/`, `/fr/conditions/` et `/fr/assistance/` (et leurs équivalents anglais) sont liées depuis le pied de page.

## Avant la mise en ligne

- [ ] `NEXT_PUBLIC_SITE_URL` : l'adresse du site. Sans elle, pas de QR code et la page demande à ne pas être indexée.
- [ ] `assets/screens/` : remplacer les images issues des maquettes par de vraies captures.
- [ ] Jeton Mixpanel web : `DEFAULT_MIXPANEL_TOKEN` dans `src/config/site.ts`, ou `NEXT_PUBLIC_MIXPANEL_TOKEN` pour le remplacer. Projet distinct de l'application.

## Publier l'app sur un store

Dans `src/config/site.ts`, remplacer `url: null` par l'adresse du store, puis reconstruire le site.
Le bouton « Bientôt disponible » devient le badge officiel, partout sur la page.

Le système du visiteur est lu avant l'affichage (`src/lib/platform.ts`), puis `globals.css` choisit les boutons.
Il n'y a jamais de redirection vers un store.

## Changer les captures

Mettre les images dans `assets/screens/<langue>/`, puis lancer `npm run images`. Largeur conseillée : 780 px ou plus.

| Fichier | Où | Contenu |
| --- | --- | --- |
| `home` | haut de page | écran d'accueil entier |
| `mark` | Préservez vos prières | feuille pour cocher une prière, recadrée |
| `regularity` | Progressez à votre rythme | série, paliers et calendrier, recadrés |
| `time` | Choisissez votre heure | feuille de choix de l'heure, recadrée |
| `khushu` | Cultivez votre présence | bilan de khushu, recadré (manquant : `Breath.tsx` affiche une respiration à la place) |

Une langue sans capture utilise celle du français.

## Animations

Tout est en CSS dans `globals.css`, sans bibliothèque. L'état de repos est l'état final : sans JavaScript,
ou avec « réduire les animations » activé sur l'appareil, la page s'affiche complète et immobile.

- Apparition au défilement : ajouter `data-reveal` au bloc (`src/lib/reveal.ts`), puis `Words` pour un titre, `rise` pour une image ou `icon-draw` pour une icône.
- Journée à essayer (`DayTracker.tsx`) : le visiteur coche les cinq prières. Rien n'est enregistré ni mesuré.

## Ajouter une langue

1. Copier `messages/fr.json` et traduire.
2. Ajouter la langue dans `src/i18n/locales.ts`.
3. Ajouter ses badges officiels dans `public/badges/` (`app-store-xx.svg`, `google-play-xx.png`).

`/` envoie vers la langue déjà choisie, sinon vers celle du navigateur. `/fr/` et `/en/` ne redirigent jamais.

## Mesure d'audience

Rien n'est chargé ni envoyé avant l'accord du visiteur. Un refus, ou le signal Global Privacy Control, coupe tout.
Le choix se modifie depuis le pied de page. Les données vont chez Mixpanel, région Europe, sans adresse IP.

| Événement | Propriétés en plus |
| --- | --- |
| `landing_page_viewed` | |
| `store_download_clicked` | `store`, `placement` (`header`, `hero`, `footer`) |
| `qr_code_displayed` | |
| `language_changed` | `from`, `to` |

Tous portent `os`, `language`, `traffic_source` (domaine seul) et les paramètres `utm_*` présents.

## Déployer

Commande `npm run build`, dossier à publier `out/`, sur n'importe quel hébergeur statique
(Cloudflare Pages, Netlify, Vercel, Nginx). Dossier racine du projet : `apps/landing`.
Le site doit être servi à la racine d'un domaine, avec `404.html` comme page d'erreur.
Les variables `NEXT_PUBLIC_*` sont lues pendant la construction : reconstruire après un changement.
Sur l'hébergeur, définir `NEXT_PUBLIC_SITE_URL` (l'adresse publique). Le jeton Mixpanel web a une valeur par défaut dans le code ; `NEXT_PUBLIC_MIXPANEL_TOKEN` la remplace si besoin.

Sur Dokploy, Nixpacks lit `nixpacks.toml` : Node 22, puis `npm start` qui sert `out/`.
`next start` ne convient pas : le site est un export statique. Node 18 fait échouer `next build`.
