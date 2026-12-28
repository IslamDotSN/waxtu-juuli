# Essais

État au 28 décembre 2026. « Passé » veut dire exécuté ici, sur un serveur Linux. Aucun vrai téléphone n'a été utilisé.

## Exécutés

| Essai | Résultat |
| --- | --- |
| Suite complète de l'app mobile : 17 suites, 144 tests, dont 44 pour le mode | Passé |
| Typecheck et lint | Passé, avec 11 avertissements qui existaient déjà dans `analytics.test.ts` |
| Moteur : tous les délais, limites, chevauchement, minuit, lieu et fuseau, données incohérentes, répétition | Passé |
| Lien app / téléphone avec un faux module : prière cochée, pause, arrêt, échec, accès retiré, désactivation | Passé |
| Module Android : compilation et 7 essais simulés (Robolectric, Android 14) | Passé |
| Projets iPhone et Android générés pour les deux variantes, puis comparés | Passé : la variante standard n'a ni module, ni extension, ni Family Controls |
| Manifestes Android fusionnés des deux variantes | Passé : la variante standard n'a aucun ajout du mode. Elle contient déjà `SYSTEM_ALERT_WINDOW`, venu du modèle d'Expo |
| Contenu JavaScript de la variante standard, Android et iPhone | Passé : aucun écran, texte ou appel du mode |
| Écrans dans un navigateur avec un faux module, FR et EN | Passé, relus en images |
| Syntaxe des fichiers Swift, avec un analyseur (pas le compilateur d'Apple) | Passé |

Relancer les essais Android :

```bash
cd apps/mobile && PRAYER_FOCUS=1 npx expo prebuild --platform android
cd android && PRAYER_FOCUS=1 ./gradlew :aflaha-focus:testDebugUnitTest
```

## Non exécutés

| Essai | Ce qui manque |
| --- | --- |
| Compilation du code Swift | Un Mac, ou un build autorisé |
| Écran d'Apple, sélecteur, réveils, retrait de l'accès | iPhone réel (iOS 16.4, 17, 18 et version actuelle) |
| Build complet de l'app, standard et expérimental | Non lancé, ton accord est nécessaire pour EAS |
| Détection d'une appli, écran par-dessus, délai réel | Téléphones réels : Samsung, Xiaomi, Tecno ou Infinix, Pixel |
| Redémarrage, économie de batterie, mode avion, service tué par le système | Téléphones réels |
| Consommation de batterie sur une journée | Téléphones réels |
| VoiceOver, TalkBack et grandes tailles de texte | Téléphones réels |
| Textes ES et ID relus par une personne qui parle la langue | Relecture |
| Écrans ES et ID en images | Non fait |

## Sur un vrai téléphone, dans l'ordre

1. Refuser à chaque étape : l'app marche comme avant et ne redemande rien.
2. Activer, attendre le début d'une session avec Aflaha fermée, ouvrir une appli choisie puis une autre.
3. Cocher la prière en mode avion : déblocage immédiat.
4. Ne rien cocher : déblocage à la limite, **app fermée**. C'est l'essai le plus important sur iPhone.
5. Pause de 15 min depuis l'écran, avec reprise. Arrêt de la session.
6. Deux sessions en même temps, avec « toute la plage » : cocher l'une ne libère pas l'autre.
7. Redémarrer pendant une session. Changer l'heure, puis le fuseau.
8. Retirer l'accès pendant une session. Désinstaller pendant une session.
9. Vérifier rappels, statuts, synchronisation et coffrets.

## Avant une publication

- [ ] Moteur, écrans, durée maximale et accès exceptionnel validés par le responsable
- [ ] Family Controls accordé pour les quatre identifiants, preuve notée dans [ios.md](ios.md)
- [ ] Approche Android et déclarations validées
- [ ] Essais sur vrais téléphones passés
- [ ] Sauvegarde du téléphone traitée, politique de confidentialité et fiches à jour, lien dans l'app
- [ ] Textes EN, ES et ID relus
- [ ] Version de transition écrite et essayée, voir [rollback.md](rollback.md)
- [ ] Plan de revue validé pour chaque store
- [ ] Garde-fou du profil `production` retiré par une décision explicite

## Sources

Pages consultées le 28 décembre 2026. L'outil de lecture a servi des copies datées du 6 au 27 décembre 2026 : à relire en direct avant tout envoi.

- [Demander Family Controls](https://developer.apple.com/documentation/familycontrols/requesting-the-family-controls-entitlement)
- [Règles de l'App Store](https://developer.apple.com/app-store/review/guidelines/) (la fin de la partie 5 n'a pas été relue)
- [App Privacy](https://developer.apple.com/app-store/app-privacy-details/)
- [Google Play : services de premier plan](https://support.google.com/googleplay/android-developer/answer/13392821)
- [Google Play : permissions sensibles](https://support.google.com/googleplay/android-developer/answer/16558241)
- [Google Play : information et consentement](https://support.google.com/googleplay/android-developer/answer/11150561)
- [Google Play : données utilisateur](https://support.google.com/googleplay/android-developer/answer/10144311)
- [Google Play : AccessibilityService](https://support.google.com/googleplay/android-developer/answer/10964491), lue pendant le cadrage
- [Android : service `specialUse`](https://developer.android.com/develop/background-work/services/fgs/service-types)
- [Android : démarrage en arrière-plan](https://developer.android.com/develop/background-work/services/fgs/restrictions-bg-start)

Non relues : les pages générales `familycontrols`, `managedsettings` et `deviceactivity` d'Apple, et le guide Expo.
