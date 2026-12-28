# iPhone : dossier

## Statut de la demande Family Controls

| Identifiant | Rôle | Statut | Preuve et date |
| --- | --- | --- | --- |
| `app.aflaha` | App | À VÉRIFIER | Aucune preuve reçue, 28 décembre 2026 |
| `app.aflaha.ActivityMonitorExtension` | Début et fin des sessions | À VÉRIFIER | Aucune preuve reçue, 28 décembre 2026 |
| `app.aflaha.ShieldAction` | Boutons de l'écran | À VÉRIFIER | Aucune preuve reçue, 28 décembre 2026 |
| `app.aflaha.ShieldConfiguration` | Texte de l'écran | À VÉRIFIER | Aucune preuve reçue, 28 décembre 2026 |

## À faire par le titulaire du compte

1. Créer les trois identifiants d'extension s'ils n'existent pas, avec l'App Group `group.app.aflaha`.
2. Demander Family Controls pour **chacun des quatre identifiants**, avec
   [le formulaire d'Apple](https://developer.apple.com/contact/request/family-controls-distribution) ou l'onglet
   *Capability Requests* du compte. Seul le titulaire (*Account Holder*) peut le faire.
3. Attendre le statut *Assigned*, puis vérifier que *Provisioning Support* contient les distributions voulues.
4. Noter ici la date et une capture.

**Sans cet accord**, seul un build signé en développement fonctionne : `expo run:ios --device` depuis un Mac, sur un
iPhone enregistré. Le profil EAS `prayer-focus` est en distribution interne (ad hoc) : il a donc probablement besoin de
l'accord aussi. Ne pas le lancer avant.

L'accord d'Apple ne vaut pas validation de l'app par la revue.

## Limites

- iOS 16.4 ou plus, comme Aflaha.
- iOS peut réveiller l'extension en retard, ou pas du tout. Chaque session a deux réveils de fin, à une minute d'écart.
  Si la fin d'une session en cours ne peut pas être programmée, aucune restriction n'est posée. Ouvrir Aflaha corrige aussi l'état.
- 9 sessions sont programmées à la fois (limite de 20 surveillances). L'extension programme la suite à chaque réveil.
- Après un changement de fuseau horaire, il faut ouvrir Aflaha pour recaler les réveils.
- L'écran d'Apple n'a que deux boutons et ne peut pas ouvrir Aflaha : « Fermer l'appli » et « Pause de 15 min ».
  Arrêter la session se fait dans Aflaha.
- Les restrictions utilisent un espace nommé `aflaha.rendez-vous`. Les autres réglages de Temps d'écran ne sont pas touchés.

## Texte proposé pour la demande (anglais)

> Aflaha helps Muslims keep up with their five daily prayers. Appointment Mode is an optional self-control feature for
> the device owner. The user picks distracting apps with FamilyActivityPicker. Around each prayer time the user selected,
> Aflaha shields those apps until the user marks the prayer as done, pauses, stops the session, or a time limit is reached.
> We use individual authorization only. It is not parental control or monitoring. Selections stay on the device as opaque
> tokens. We do not read usage data and do not use the DeviceActivityReport extension.

## Brouillon des *Notes for Review*

> **New: Appointment Mode (optional, off by default)**
> Appointment Mode uses the Screen Time API with individual authorization to help users put distracting apps aside around prayer times.
>
> How to test on a real iPhone:
> 1. Open Aflaha, go to Settings > Appointment Mode, tap Start.
> 2. Read the disclosure, tap "I agree and continue", then allow Screen Time access.
> 3. Choose one or more apps in Apple's picker.
> 4. Keep all five prayers. Choose 30 minutes before the prayer and "The whole window" as the limit. This makes sessions as long as possible.
> 5. Tap "Turn on the mode". If a prayer window is open and the prayer is not marked, the session starts immediately.
>    Otherwise the page shows when the next session starts.
> 6. Open a chosen app: our shield appears. "15 min pause" removes it for 15 minutes.
> 7. Back in Aflaha, tap "I prayed": the shield is removed immediately. This works offline.
> 8. Turn the switch off, or tap Settings > Appointment Mode > Permissions > Manage to remove access.
>
> The user can pause, stop or turn off the mode at any time. No selection, token or usage data leaves the device.
> There is no hidden behavior and no remote switch.

À compléter avant envoi : compte de démonstration si la connexion est exigée, et heures de prière du lieu de la revue.
Avec « toute la plage », une session est active presque toute la journée si aucune prière n'est cochée. Il reste un trou
entre le lever du soleil et 30 min avant Tisbar, et après la fin de Guéwé.
