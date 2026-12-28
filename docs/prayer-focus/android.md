# Android : dossier

## Approche retenue

Pendant une session, un service de premier plan regarde toutes les 0,7 seconde quelle appli est ouverte, écran allumé
seulement. Si c'est une appli choisie, il ouvre l'écran d'Aflaha par-dessus. Entre deux sessions, il attend sans rien lire.

Ce n'est pas une suspension par le système. L'appli peut apparaître un instant, et certaines marques peuvent arrêter le service.

## Déclarations à préparer dans la Play Console

Statut de toutes les lignes : **NON DEMANDÉ**, 28 décembre 2026. Aucune fiche n'a été modifiée.

| Sujet | Ce que Google demande | Proposition |
| --- | --- | --- |
| Service `specialUse` | Description, effet d'une interruption, lien vers une vidéo, et motif dans le manifeste | Texte ci-dessous. Le motif est déjà dans le manifeste du module |
| Applis installées | Information dans l'app, puis accord, juste avant l'accès | Étape « Chercher les applis à proposer » |
| Données d'utilisation | Même règle d'information et d'accord | Étape « Accès aux données d'utilisation » |
| Sécurité des données | Fiche à jour et cohérente avec le code | Voir [donnees.md](donnees.md) |
| Fiche store | Le mode doit être décrit | Texte ci-dessous |

`QUERY_ALL_PACKAGES`, `AccessibilityService` et les alarmes exactes ne sont pas utilisés : pas de déclaration à faire.
Les pages consultées ne donnent pas de règle propre à `PACKAGE_USAGE_STATS`. À VÉRIFIER dans la Play Console au moment de l'envoi.

### Description du service (anglais)

> Appointment Mode is an optional feature the user turns on. Around the prayer times the user selected, the service checks
> whether one of the apps the user chose is open, and shows a reminder screen over it. It stops when the user marks the
> prayer, pauses, stops the session, or the time limit is reached. A notification is always visible.
>
> If the service is deferred or interrupted, the reminder screen does not appear at prayer time, which is the only moment
> the feature is useful. No other foreground service type describes this use.

### Fiche store (proposition)

> **FR** Mode Rendez-vous (facultatif) : choisis les applis qui te distraient, et Aflaha te rappelle ton rendez-vous quand
> tu les ouvres autour de la prière. Pour cela, Aflaha demande l'accès aux données d'utilisation et l'affichage
> par-dessus les autres applis. Ces informations restent sur ton téléphone.
>
> **EN** Appointment Mode (optional): choose the apps that distract you, and Aflaha reminds you of your appointment when you
> open them around prayer time. For this, Aflaha asks for usage access and permission to display over other apps. This
> information stays on your phone.

## Scénario de la vidéo

1. Réglages > Mode Rendez-vous, lire la présentation, « Commencer ».
2. Refuser une fois : montrer que l'app marche normalement.
3. Recommencer, accepter la recherche des applis, choisir WhatsApp.
4. Accepter l'accès aux données d'utilisation, montrer la page d'Android.
5. Accepter l'affichage par-dessus les autres applis, montrer la page d'Android.
6. Choisir les prières et la limite, lire le résumé, activer.
7. Montrer la notification, ouvrir WhatsApp : l'écran apparaît. Ouvrir une appli non choisie : rien.
8. Pause de 15 min, puis reprise.
9. Cocher la prière en mode avion : WhatsApp s'ouvre normalement.
10. Désactiver, montrer que la notification disparaît, puis retirer les accès.

## Limites à tester sur de vrais téléphones

- Xiaomi, Tecno, Infinix, Samsung : économie de batterie qui arrête le service. L'app le dit à son ouverture et propose de réessayer.
- App installée hors du Play Store : Android peut griser l'accès aux données d'utilisation. L'app explique comment l'autoriser.
- Appels WhatsApp ou Messenger : l'écran d'appel appartient à l'appli choisie, il peut donc être couvert. L'app le dit dès la présentation.
- Écran partagé et image dans l'image : comportement inconnu.
- Android 15 et plus : un service arrêté par le système ne peut pas toujours redémarrer en arrière-plan. Il repart à
  l'ouverture d'Aflaha, au redémarrage du téléphone ou au changement d'heure.
- La notification reste visible aussi entre les sessions, tant que le mode est activé.
