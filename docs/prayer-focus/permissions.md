# API et permissions

Statuts possibles : NON DEMANDÉ, EN ATTENTE, ACCORDÉ, REFUSÉ, À VÉRIFIER. État au 28 décembre 2026.

Le mode n'ajoute rien aux profils `production`, `preview` et `development`. Tout ce qui suit vient du profil `prayer-focus`.

**Déjà présent avant ce travail :** le modèle d'Expo met `SYSTEM_ALERT_WINDOW` dans le manifeste Android de l'app
standard, sans lien avec le mode. Aflaha n'en a pas besoin aujourd'hui. On peut la retirer avec
`android.blockedPermissions` dans `app.json`, dans une PR séparée.

## iPhone

| API ou droit | Pourquoi | Moment de la demande | Données lues | Retrait | Risque | Statut |
| --- | --- | --- | --- | --- | --- | --- |
| Family Controls, accord individuel | Condition de Temps d'écran | Étape 1, après « J'accepte et je continue » | Aucune | Réglages iPhone, ou « Gérer » dans le mode | Élevé : accord d'Apple nécessaire | À VÉRIFIER |
| `FamilyActivityPicker` | Choisir les applis | Étape 2, ouvert par la personne | Jetons opaques et leur nombre | Modifier ou effacer le choix | Faible | Sans demande séparée |
| `ManagedSettings` | Poser l'écran | Pendant une session | Aucune | Pause, arrêt, désactivation | Moyen | Sans demande séparée |
| `DeviceActivity` | Réveiller l'extension au début et à la fin | À l'activation | Aucune donnée d'usage lue | Désactivation | Moyen : réveils non garantis | Sans demande séparée |
| App Group `group.app.aflaha` | Partager le plan avec les extensions | Aucun | Plan et jetons, sur l'appareil | Désactivation | Faible, déjà utilisé par les widgets | À VÉRIFIER pour les nouvelles extensions |

Alternative étudiée : la bibliothèque `react-native-device-activity`. Écartée, car elle utilise l'espace de réglages
commun et contient du code réseau dans ses extensions.

## Android

| Permission | Pourquoi | Moment de la demande | Données lues | Retrait | Risque | Statut |
| --- | --- | --- | --- | --- | --- | --- |
| `<queries>` de 15 applis | Proposer celles qui sont installées | Accord à l'étape 1, sans fenêtre Android | Présence, nom et icône de ces 15 applis | Effacer mes choix | Moyen : donnée sensible pour Google | NON DEMANDÉ |
| `PACKAGE_USAGE_STATS` | Savoir si une appli choisie est ouverte | Étape 3 | Applis ouvertes dans les 12 dernières heures. Seul le nom de la dernière reste en mémoire | Réglages Android | Moyen à élevé | NON DEMANDÉ |
| `SYSTEM_ALERT_WINDOW` | Ouvrir notre écran depuis l'arrière-plan | Étape 4 | Aucune | Réglages Android | Moyen | NON DEMANDÉ |
| `FOREGROUND_SERVICE_SPECIAL_USE` | Continuer quand Aflaha est fermée | Notification visible | Aucune | Désactivation | Moyen à élevé : revue Google | NON DEMANDÉ |
| `RECEIVE_BOOT_COMPLETED` | Reprendre après un redémarrage | Aucun | Aucune | Désactivation | Faible | Sans déclaration connue |

« Statut » parle ici des déclarations dans la Play Console. Rien n'y a été envoyé.

Alternatives écartées : `AccessibilityService` (lit bien plus que nécessaire), `QUERY_ALL_PACKAGES` (inventaire complet),
alarmes exactes (permission de plus, et le service doit tourner pendant la session de toute façon), administrateur de
l'appareil, VPN.
