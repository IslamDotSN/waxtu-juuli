# Retour en arrière

## Tant que la branche n'est pas mergée

Rien à faire : l'app publiée ne contient pas le mode. Sur un téléphone d'essai, désactiver le mode, puis installer un build normal.

## Après une publication éventuelle

1. **Version de transition.** Elle garde les modules natifs, et appelle `disableAndClear()` à l'ouverture au lieu d'activer
   le mode. Les restrictions et le service s'arrêtent, et les choix sont oubliés.
2. **Version suivante.** Build sans `PRAYER_FOCUS=1` : module, extensions, permissions et service disparaissent.
3. Mettre à jour les fiches et la politique de confidentialité.

La version de transition n'est pas écrite. Elle compte surtout sur iPhone, où une restriction appartient au système.

Un arrêt à distance pourrait être ajouté plus tard, seulement pour couper un mode déjà approuvé. Il n'existe pas aujourd'hui.

## Cas d'échec

| Cas | Ce qui se passe | Secours pour la personne |
| --- | --- | --- |
| iPhone : aucun des deux réveils de fin ne vient | Les applis restent couvertes après la limite | Ouvrir Aflaha, toucher « Pause de 15 min », ou retirer l'accès dans Réglages > Temps d'écran |
| iPhone : Aflaha désinstallée pendant une session | iOS devrait lever les restrictions. À VÉRIFIER sur appareil | Réglages > Temps d'écran |
| Android : service arrêté | Plus de restriction | Ouvrir Aflaha et toucher « Réessayer » |
| Android : Aflaha plante | L'écran disparaît avec elle | Aucun geste nécessaire |
| Accès retiré | Plus de restriction, l'app dit qu'il manque une autorisation | Redonner l'accès, ou désactiver le mode |
| Heure du téléphone changée | Le plan est relu à la nouvelle heure | Ouvrir Aflaha |
| Position ou horaires incohérents | Aucune session | Aucun geste nécessaire |

Le mode ne modifie ni les prières, ni les rappels, ni la synchronisation. Le retirer ne change donc rien au reste de l'app.
