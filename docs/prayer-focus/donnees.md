# Données

## Matrice du mode

| Donnée | Où | Envoyée | Durée | Suppression |
| --- | --- | --- | --- | --- |
| Applis choisies (Android) | Stockage local d'Aflaha | Non | Tant que la personne les garde | « Désactiver et effacer mes choix » ou désinstallation |
| Jetons d'Apple (iPhone) | App Group, sur l'iPhone | Non | Idem | Idem |
| Nombre d'éléments choisis (iPhone) | Stockage local | Non | Idem | Idem |
| Prières, délais, limite, dates des accords | Stockage local | Non | Idem | Idem |
| Plan des 7 prochains jours | Stockage local | Non | Remplacé à chaque ouverture | Désactivation |
| Pauses et arrêts | Stockage local | Non | Effacés avec le plan ou à la pause suivante | Désactivation |
| Dernière appli ouverte (Android), retrouvée dans l'activité des 12 dernières heures | Mémoire du service, le nom seulement | Non | Le temps de la session | Fin du service |
| Présence de 15 applis, nom, icône (Android) | Mémoire de l'écran | Non | Tant que la page est ouverte | Automatique |

Le mode n'envoie aucun événement à Mixpanel, n'écrit aucune appli dans un journal et ne passe pas par la synchronisation
du compte. `focusIsolation.test.ts` cherche ces appels dans le code du mode. Une exception : si Android refuse de démarrer
le service, son message d'erreur va dans le journal local du téléphone, sans nom d'appli.

La page du mode est comptée dans Mixpanel comme la page « réglages », sans rien de plus.

**À vérifier avant publication : la sauvegarde du téléphone.** Android et iCloud peuvent sauvegarder le stockage local
d'une app. Les choix pourraient donc être copiés dans la sauvegarde personnelle de l'utilisateur. Il faut soit exclure ces
fichiers, soit l'écrire dans la politique.

## Données déjà traitées par Aflaha

Le mode n'y ajoute rien, mais les fiches doivent rester justes pour toute l'app. D'après `PRIVACY.md` et le code :
compte (identifiant, e-mail, nom), suivi religieux, position, sexe si renseigné, événements d'usage chez Mixpanel. Aflaha
**collecte donc des données**, dont certaines sont sensibles.

## Propositions, à valider

**Politique de confidentialité, nouveau paragraphe :**

> **Mode Rendez-vous.** Si tu actives ce mode, tes choix d'applis, de prières et de durée restent sur ton téléphone. Sur
> Android, Aflaha vérifie si certaines applis connues sont installées et, pendant une session, quelle appli est ouverte.
> Sur iPhone, Apple ne nous dit pas quelles applis tu choisis. Rien de tout cela n'est envoyé à Aflaha, à Mixpanel ou à un
> autre service. Tu peux tout effacer dans Réglages > Mode Rendez-vous.

**App Privacy (Apple).** Apple appelle « collecter » le fait d'envoyer une donnée hors de l'appareil. Le mode ne crée donc
pas de nouvelle ligne. Les lignes existantes d'Aflaha restent à déclarer.

**Sécurité des données (Google).** Même analyse proposée pour « Applis installées » et « Activité dans les applis », à
confirmer avec l'aide de la fiche au moment de l'envoi. L'information et l'accord dans l'app restent obligatoires.

**Lien dans l'app.** Apple demande un lien vers la politique de confidentialité dans l'app. Aflaha n'en a pas aujourd'hui,
et le site n'a pas encore d'adresse configurée. Le mode affiche un résumé, sans lien. À ajouter avant publication.
