# Mode Rendez-vous (expérimental)

Avant chaque prière choisie, un écran apparaît sur les applis qui distraient la personne. Il disparaît dès qu'elle
coche sa prière, fait une pause, arrête la session, ou quand la limite est atteinte.

**Ce mode n'est pas dans l'app publiée.** Il n'existe que dans un build fait avec `PRAYER_FOCUS=1`.

| Document | Contenu |
| --- | --- |
| [permissions.md](permissions.md) | Chaque API et permission, sa raison, son risque et son statut |
| [ios.md](ios.md) | Demande à Apple, identifiants, notes pour la revue |
| [android.md](android.md) | Déclarations Google Play, scénario de la vidéo |
| [consentement.md](consentement.md) | Textes de consentement FR et EN, parcours complet |
| [donnees.md](donnees.md) | Matrice des données, propositions pour les fiches de confidentialité |
| [rollback.md](rollback.md) | Retour en arrière et cas d'échec |
| [tests.md](tests.md) | Essais exécutés et non exécutés, liste avant publication |

## Fonctionnement

- `apps/mobile/src/focus/engine.ts` calcule les sessions à partir des horaires existants. Il ne coche jamais une prière.
- Début : entrée de la prière moins le délai choisi (0, 5, 10, 15, 20 ou 30 min, commun ou par prière).
- Fin : la prière est cochée (à l'heure, en retard, manquée ou dispensée), ou la limite arrive. La limite est 30, 60 ou
  90 min après l'entrée, ou toute la plage. Elle ne dépasse jamais la fin de la plage déjà définie dans Aflaha.
- Pause de 15 min ou arrêt de la session : à tout moment, sans justification, sans cocher la prière. S'il y a deux
  sessions en même temps, la pause et l'arrêt portent sur les deux. Cocher une prière ne libère que la sienne.
- `src/focus/FocusContext.tsx` remet au téléphone un plan de 7 jours. Le téléphone l'applique sans l'app et sans réseau.
  Si Aflaha n'est pas ouverte pendant 7 jours, le plan s'épuise et rien n'est restreint.
- L'app dit « Session en cours » seulement si le téléphone confirme. Sinon elle dit que les applis ne sont pas en attente.

## Isolation

| Ce qui est propre au mode | Comment l'app publiée l'exclut |
| --- | --- |
| Modules Swift et Kotlin, `experimental/prayer-focus/modules` | Hors de `modules/`, donc invisibles pour l'autolinking. `plugin.js` les ajoute |
| Trois extensions iPhone et droit Family Controls | Ajoutés par `plugin.js` seulement |
| Service, permissions et `<queries>` Android | Dans le manifeste du module, donc absents avec lui. Voir [permissions.md](permissions.md) pour `SYSTEM_ALERT_WINDOW`, que le modèle d'Expo ajoute déjà |
| Écrans et textes, `src/focus` | Metro prend `entry.tsx`, qui est vide, sauf avec `PRAYER_FOCUS=1` |
| Interrupteur local | `extra.prayerFocus`, absent par défaut |
| `@bacons/apple-targets` (MIT) | Outil de génération, dépendance de développement. Son module natif est exclu dans `package.json` |

`app.config.js` refuse `PRAYER_FOCUS=1` avec le profil EAS `production`. L'app publiée garde seulement une route
`/rendez-vous` vide, qui renvoie aux Réglages. `__tests__/focusIsolation.test.ts` surveille ces règles dans la CI.

## Essayer le mode

L'identité de l'app ne change pas : ce build **remplace** Aflaha sur le téléphone d'essai.

```bash
cd apps/mobile
rm -rf ios android                                   # dossiers générés
PRAYER_FOCUS=1 npx expo prebuild
PRAYER_FOCUS=1 npx expo run:android --device         # ou run:ios --device, sur un Mac
```

Garde `PRAYER_FOCUS=1` aussi pour `npx expo start`, sinon Metro sert les écrans sans le mode.

Le profil EAS `prayer-focus` (distribution interne) est prêt mais n'a jamais été lancé. Pour revenir à l'app normale :
`rm -rf ios android`, puis un build sans la variable.

## Ajouter une appli à la liste Android

L'ajouter dans `ChoosableApps.kt`, dans `<queries>` du manifeste du module et dans `APP_NAMES` de
`src/focus/FocusConsentView.tsx`. Le test d'isolation vérifie que les deux premières listes sont identiques.
