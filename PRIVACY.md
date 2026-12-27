# Politique de confidentialité d’Aflaha

Dernière mise à jour : 22 décembre 2026

Aflaha est une application qui aide à suivre les prières, les séries, le jeûne et, lorsque la fonction est ouverte, les Trésors de la réussite.

## Ce que l’application enregistre

**Compte.** La connexion se fait avec Apple, Google ou Facebook, via Supabase. Nous recevons l’identifiant du compte et, selon le fournisseur, l’adresse e-mail et le nom affiché par ce fournisseur.

**Suivi religieux.** Sur ton téléphone, puis sur le serveur Aflaha lorsque tu es connecté : statuts des prières, bilans de khushu, lieu de prière indiqué (mosquée ou ailleurs), jeûne, Ramadan, réglages, rappels, nom de mosquée et temps de trajet que tu saisis, et sexe si tu le renseignes. Le sexe sert à proposer la dispense de prière aux femmes et à adapter le rappel de la mosquée. Il n’est pas envoyé à Mixpanel.

**Position.** Si tu l’autorises, la position sert à calculer les heures de prière et à afficher la ville. La ville, la latitude et la longitude sont gardées avec ton compte pour retrouver tes heures. Sans autorisation, l’application utilise Dakar. Les notifications de prière sont calculées et programmées sur le téléphone.

**Trésors.** Si la fonction est ouverte pour ton compte : coffrets découverts, cadeaux ouverts, favoris et lectures.

**Mesure d’usage.** Mixpanel, hébergé en Europe, reçoit des événements d’usage (écrans ouverts, prière cochée, connexion commencée, réglage changé) et l’identifiant du compte. Nous n’y envoyons ni e-mail, ni nom, ni coordonnées GPS, ni notes de khushu. L’adresse IP n’est pas utilisée pour te géolocaliser dans Mixpanel.

## Pourquoi

Ces données servent à afficher tes heures, tes séries et tes réglages, à synchroniser ton compte entre tes appareils, à te prévenir des prières sur ton téléphone, et à comprendre quelles parties de l’application sont utilisées. Nous ne vendons pas ces données.

## Où elles sont gardées

- Sur le téléphone, pour que l’application fonctionne sans réseau.
- Sur le serveur Aflaha (base PostgreSQL), pour le compte connecté.
- Chez Supabase, pour l’authentification.
- Chez Mixpanel (Union européenne), pour la mesure d’usage.
- Chez Apple, Google ou Facebook, uniquement pour la connexion que tu choisis.

## Durée et suppression

Les données du compte restent tant que le compte existe. Dans Réglages, tu peux supprimer le compte : les données Aflaha liées à ce compte sont effacées du serveur. La suppression du compte chez Apple, Google ou Facebook se fait auprès de ces services. Tu peux aussi retirer l’accès à la position et aux notifications dans les réglages du téléphone.

## Enfants

Aflaha n’est pas destinée aux enfants de moins de 13 ans, et nous ne cherchons pas à collecter leurs données.

## Contact

Pour une question sur tes données : katakeynii@gmail.com
