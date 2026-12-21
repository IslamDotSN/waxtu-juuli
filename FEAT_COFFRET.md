Voici un prompt complet destiné à ton agent de développement. Il reprend l'ensemble des décisions prises concernant les **Trésors de la réussite d'Aflaha**, avec l'intégration dans l'application Expo existante, la gestion des données dans Supabase et la création d'un back-office éditorial.

# **Prompt pour l'agent de développement**

## **1. Contexte et objectif**

Tu travailles sur **Aflaha**, une application mobile musulmane développée avec Expo et utilisant Supabase comme backend.

L'objectif est d'intégrer une nouvelle fonctionnalité appelée « Les Trésors de la réussite », inspirée des versets 1 à 11 de la sourate Al-Mu'minûn.

Cette fonctionnalité doit encourager la constance dans la prière tout en permettant à l'utilisateur de constituer progressivement une bibliothèque personnelle de rappels spirituels.

Le travail comprend trois parties :

- L'intégration des fonctionnalités et écrans dans l'application Expo existante.
- La mise en place de la base de données et de la logique métier dans Supabase.
- La création d'un back-office avec Next.js, Tailwind CSS et shadcn/ui.

## **2. Analyse préalable du projet**

Avant toute implémentation :

- Analyse l'architecture du projet Expo existant.
- Identifie le système de navigation, d'authentification et de gestion d'état.
- Analyse le système actuel de suivi et de validation des prières.
- Identifie le design system, les composants réutilisables et les conventions de développement.
- Examine le schéma Supabase existant.
- Vérifie si un back-office ou un système de rôles existe déjà.
- Présente un plan d'implémentation avant de modifier le projet.

Ne recrée pas les fonctionnalités existantes et préserve l'identité visuelle actuelle d'Aflaha.

## **3. Terminologie métier**

| Entité                 | Définition                                                                                                |
| ---------------------- | --------------------------------------------------------------------------------------------------------- |
| Coffret                | Collection de contenus spirituels regroupés autour d'une thématique.                                      |
| Cadeau                 | Contenu spirituel individuel appartenant à un coffret.                                                    |
| Collection personnelle | Ensemble des coffrets et cadeaux découverts par un utilisateur.                                           |
| Cycle                  | Trois jours consécutifs durant lesquels les cinq prières obligatoires ont été accomplies dans leur temps. |
| Rappel complet         | Ensemble des cadeaux d'un coffret, organisés dans un ordre pédagogique.                                   |

Un coffret peut contenir un nombre variable de cadeaux. Ne pas limiter techniquement un coffret à cinq cadeaux.

## **4. Règles métier d'attribution**

### **4.1. Déclenchement**

Un utilisateur obtient un cadeau lorsqu'il accomplit les cinq prières obligatoires dans leur temps pendant trois jours consécutifs.

Cela représente quinze prières réparties sur trois journées complètes.

- Fajr
- Dhuhr
- Asr
- Maghrib
- Isha

Les cycles ne doivent pas se chevaucher.

| Jour | Résultat              | Progression     |
| ---- | --------------------- | --------------- |
| J1   | 5/5 prières à l'heure | 1/3             |
| J2   | 5/5 prières à l'heure | 2/3             |
| J3   | 5/5 prières à l'heure | Cadeau débloqué |
| J4   | 5/5 prières à l'heure | 1/3             |
| J5   | 5/5 prières à l'heure | 2/3             |
| J6   | 5/5 prières à l'heure | Cadeau débloqué |

En cas de journée non validée, le cycle en cours est réinitialisé, mais aucun cadeau ou coffret déjà acquis n'est perdu.

Prendre en compte les fuseaux horaires, les journées de prière et les dispenses religieuses selon les règles existantes de l'application. Une dispense reconnue ne doit pas être traitée comme un échec.

### **4.2. Attribution aléatoire**

Le choix du cadeau doit être effectué côté serveur à partir des contenus éligibles.

L'attribution ne doit pas suivre l'ordre pédagogique des cadeaux ni l'ordre de création des coffrets.

L'algorithme doit respecter ces principes :

- Aucun cadeau en double pour un même utilisateur.
- Attribution uniquement depuis les coffrets et cadeaux autorisés à la distribution.
- Faible probabilité de recevoir deux cadeaux consécutifs appartenant au même coffret.
- Diversification des thématiques découvertes.
- Équilibre entre découverte de nouveaux coffrets et progression dans les coffrets existants.
- Mécanisme anti-frustration pour éviter qu'un coffret reste incomplet trop longtemps.
- Exclusion des coffrets entièrement complétés.

Utiliser un système de sélection aléatoire pondérée, plutôt qu'un tirage uniforme sur tous les cadeaux disponibles.

Les paramètres de pondération doivent être centralisés et configurables, sans être codés en dur dans l'application mobile.

### **4.3. Visibilité des coffrets**

Règle fondamentale : **un utilisateur ne doit jamais voir un coffret dont il ne possède aucun cadeau.**

- Un coffret est révélé lors de l'attribution de son premier cadeau.
- Le nom, la description et l'illustration du coffret deviennent alors accessibles.
- Les cadeaux restant à découvrir peuvent être représentés par des emplacements verrouillés.
- Le contenu des cadeaux verrouillés, leurs titres et leurs références doivent rester inconnus.
- Le nombre total de coffrets disponibles dans Aflaha ne doit pas être présenté à l'utilisateur.

Deux utilisateurs peuvent avoir des collections totalement différentes selon leur historique de découverte.

### **4.4. Complétion d'un coffret**

Lorsque tous les cadeaux d'un coffret ont été acquis :

- Le coffret passe à l'état complété pour cet utilisateur.
- Une expérience de complétion est affichée.
- Tous les contenus sont organisés selon leur ordre pédagogique défini dans le back-office.
- Un rappel de synthèse peut être débloqué si celui-ci a été configuré.
- Le coffret reste consultable indéfiniment.

Un coffret complété n'est plus éligible aux nouveaux tirages pour cet utilisateur.

## **5. Les écrans de l'application Expo**

Respecter strictement le design system existant d'Aflaha. L'expérience doit être spirituelle, chaleureuse, élégante et apaisante, sans ressembler à un casino ou à un système de récompenses commerciales.

### **Écran 1 — Progression sur l'accueil**

Ajouter un composant permettant de suivre le cycle des trois jours.

**Ton prochain trésor**

Encore une journée de constance

Jour 1

Jour 2

Jour 3

2 jours sur 3

Ce composant doit afficher la progression réelle du cycle et permettre d'accéder à la collection.

### **Écran 2 — Cadeau disponible**

Lorsqu'un nouveau cadeau a été attribué :

- Afficher une indication sur l'accueil.
- Permettre à l'utilisateur d'ouvrir son cadeau immédiatement ou ultérieurement.
- Ne pas révéler sa thématique avant son ouverture.
- Prévoir une animation légère et élégante.
- Conserver les cadeaux non ouverts, même si l'utilisateur ferme l'application.

### **Écran 3 — Découverte du cadeau**

Afficher :

- Le titre du rappel.
- Son type de contenu.
- Son contenu spirituel.
- Sa source et sa référence, le cas échéant.
- Le coffret auquel il appartient.
- Une action pour accéder au coffret.

Si le coffret est découvert pour la première fois, présenter brièvement sa thématique.

### **Écran 4 — Mes trésors**

Créer une page regroupant exclusivement les coffrets découverts.

# **Mes trésors**

L'humilité dans la prière

3/5 cadeaux

La confiance

1/5 cadeaux

La générosité

Coffret complété

La constance

2/5 cadeaux

Prévoir :

- Les coffrets en cours de découverte.
- Les coffrets complétés.
- Un état vide pour les nouveaux utilisateurs.
- Un tri par date de découverte ou progression.

### **Écran 5 — Détail d'un coffret**

Afficher :

- Son illustration.
- Son titre et sa description.
- Sa thématique coranique.
- Sa progression.
- Les cadeaux découverts.
- Les emplacements des cadeaux non découverts.
- Le rappel de synthèse, lorsqu'il est débloqué.

### **Écran 6 — Lecture d'un rappel**

Créer un écran de lecture réutilisable supportant :

- Les versets du Coran.
- Les hadiths.
- Les rappels.
- Les réflexions.
- Les conseils pratiques.
- Les invocations.

Supporter les textes arabes, le RTL, les traductions et les références.

Prévoir la possibilité d'enregistrer un rappel en favori et de le partager.

### **Écran 7 — Coffret complété**

Créer une expérience spécifique lors de la complétion d'un coffret.

L'utilisateur doit pouvoir accéder directement au rappel complet, organisé dans l'ordre pédagogique.

## **6. Architecture Supabase**

Créer les tables nécessaires via des migrations versionnées, en adaptant les noms et conventions au schéma existant.

### `treasure_chests`**&#x20;— Coffrets**

| Champ                  | Description                                  |
| ---------------------- | -------------------------------------------- |
| `id`                   | Identifiant unique                           |
| `slug`                 | Identifiant textuel unique                   |
| `title`                | Nom du coffret                               |
| `arabic_title`         | Nom en arabe, facultatif                     |
| `description`          | Description                                  |
| `cover_image_url`      | Illustration                                 |
| `quran_reference`      | Verset ou groupe de versets associé          |
| `completion_content`   | Rappel de synthèse                           |
| `status`               | Brouillon, publié, désactivé                 |
| `distribution_enabled` | Autorisation d'attribuer de nouveaux cadeaux |
| `distribution_weight`  | Pondération pour le tirage                   |
| `created_at`           | Date de création                             |
| `updated_at`           | Date de modification                         |
| `published_at`         | Date de publication                          |

### `treasure_gifts`**&#x20;— Cadeaux**

| Champ               | Description                     |
| ------------------- | ------------------------------- |
| `id`                | Identifiant unique              |
| `chest_id`          | Coffret associé                 |
| `title`             | Titre                           |
| `content_type`      | Type de contenu spirituel       |
| `content`           | Contenu principal               |
| `arabic_content`    | Texte arabe, facultatif         |
| `source`            | Source religieuse               |
| `source_reference`  | Référence précise               |
| `source_url`        | Lien vers la source             |
| `pedagogical_order` | Position dans le rappel complet |
| `status`            | Statut éditorial                |
| `created_at`        | Date de création                |
| `updated_at`        | Date de modification            |

Types de contenus supportés :

```
type GiftContentType =
  | 'quran'
  | 'hadith'
  | 'reminder'
  | 'reflection'
  | 'practical_advice'
  | 'dua';
```

### `user_treasure_gifts`**&#x20;— Cadeaux acquis**

| Champ             | Description                         |
| ----------------- | ----------------------------------- |
| `id`              | Identifiant unique                  |
| `user_id`         | Utilisateur                         |
| `gift_id`         | Cadeau attribué                     |
| `reward_cycle_id` | Cycle ayant déclenché l'attribution |
| `awarded_at`      | Date d'attribution                  |
| `opened_at`       | Date d'ouverture                    |
| `is_favorite`     | Favori                              |

Ajouter une contrainte d'unicité sur `user_id` et `gift_id`.

### `user_treasure_chests`**&#x20;— Coffrets découverts**

| Champ           | Description        |
| --------------- | ------------------ |
| `user_id`       | Utilisateur        |
| `chest_id`      | Coffret            |
| `discovered_at` | Date de découverte |
| `completed_at`  | Date de complétion |

La progression doit être calculée à partir des cadeaux réellement acquis.

### `treasure_reward_cycles`**&#x20;— Cycles de progression**

Cette table doit permettre de conserver l'historique des cycles et de garantir qu'un même cycle ne déclenche pas plusieurs récompenses.

Prévoir notamment :

- L'utilisateur.
- Les dates du cycle.
- Le nombre de journées validées.
- Le statut du cycle.
- La date de complétion.
- La date d'attribution du cadeau.

### `treasure_settings`**&#x20;— Configuration générale**

Prévoir des paramètres permettant de contrôler :

- L'activation générale de la fonctionnalité.
- L'autorisation d'attribuer de nouveaux cadeaux.
- La durée du cycle, fixée par défaut à trois jours.
- Les paramètres du tirage pondéré.
- Les éventuelles limites temporaires d'attribution.
- Les dates de début et de fin d'une suspension programmée.

## **7. Logique serveur d'attribution**

Toute attribution doit être exécutée côté serveur, dans une fonction sécurisée et transactionnelle.

Le processus doit :

1. Vérifier l'éligibilité réelle de l'utilisateur.
2. Vérifier que le cycle n'a pas déjà donné lieu à une attribution.
3. Vérifier que la distribution est autorisée.
4. Récupérer les coffrets et cadeaux éligibles.
5. Exclure les cadeaux déjà acquis.
6. Appliquer les pondérations de sélection.
7. Sélectionner un cadeau.
8. Enregistrer l'attribution.
9. Révéler le coffret si nécessaire.
10. Vérifier si le coffret est désormais complet.

Garantir l'idempotence et gérer les appels simultanés afin d'éviter toute attribution multiple.

Le client Expo ne doit jamais pouvoir choisir directement le cadeau obtenu ni s'attribuer lui-même une récompense.

## **8. Création du back-office**

Créer une application d'administration distincte avec :

- Next.js et App Router.
- TypeScript.
- Tailwind CSS.
- shadcn/ui.
- Supabase Auth.
- Supabase Database.
- Supabase Storage pour les illustrations.

Utiliser le même projet Supabase que l'application mobile.

L'interface doit être responsive, professionnelle, simple et conçue de manière à accueillir d'autres fonctionnalités d'administration d'Aflaha à l'avenir.

### **Navigation principale**

# **a**

**aflaha** · Administration

Tableau de bord

Coffrets

Cadeaux

Historique des attributions

Configuration

### **Page 1 — Tableau de bord**

Afficher des indicateurs calculés à partir des données réelles :

- Nombre de coffrets créés.
- Nombre de coffrets publiés.
- Nombre de cadeaux disponibles.
- Nombre total de cadeaux attribués.
- Nombre de coffrets découverts.
- Nombre de coffrets complétés.
- Nombre de cadeaux attribués aujourd'hui.
- État actuel de la distribution.

### **Page 2 — Gestion des coffrets**

Permettre de :

- Créer un coffret.
- Modifier un coffret.
- Prévisualiser un coffret.
- Gérer ses cadeaux.
- Publier un coffret.
- Désactiver un coffret jamais utilisé.
- Suspendre la distribution des cadeaux d'un coffret.
- Réactiver la distribution.
- Consulter ses statistiques.
- Supprimer un brouillon jamais utilisé.

Prévoir une interface de liste avec recherche, filtres et statuts.

## **Coffrets**

Exemple d'administration

| Nom            | Cadeaux | Statut    | Distribution |
| -------------- | ------- | --------- | ------------ |
| **Al-Khushû'** | 5       | Publié    | Active       |
| **Al-Amânah**  | 8       | Publié    | Active       |
| **Al-Firdaws** | 3       | Brouillon | Suspendue    |

Aperçu interactif du contrôle de distribution.

### **Page 3 — Création et édition d'un coffret**

Le formulaire doit contenir :

- Titre.
- Titre en arabe.
- Description.
- Illustration.
- Référence coranique.
- Rappel de synthèse.
- Pondération d'attribution.
- Statut de publication.
- Liste des cadeaux associés.

Permettre de réorganiser les cadeaux par glisser-déposer afin de définir leur ordre pédagogique.

Cet ordre ne doit avoir aucune influence directe sur leur ordre d'attribution.

### **Page 4 — Création et édition d'un cadeau**

Permettre de sélectionner le coffret parent et de renseigner :

- Titre.
- Type de contenu.
- Texte principal.
- Texte arabe.
- Traduction.
- Source religieuse.
- Référence exacte.
- Lien vers la source.
- Ordre pédagogique.
- Statut éditorial.

Prévoir un éditeur de texte enrichi compatible avec l'arabe ainsi qu'une prévisualisation du rendu mobile.

Les versets, hadiths et invocations doivent pouvoir faire l'objet d'une validation éditoriale avant publication.

### **Page 5 — Configuration de la distribution**

Distinguer clairement trois mécanismes :

| Mécanisme                  | Effet                                                                         |
| -------------------------- | ----------------------------------------------------------------------------- |
| Désactivation d'un coffret | Rend indisponible un coffret qui n'a encore jamais été attribué.              |
| Suspension d'un coffret    | Empêche l'attribution de ses nouveaux cadeaux, sans retirer ceux déjà acquis. |
| Suspension globale         | Interrompt temporairement toute nouvelle distribution dans Aflaha.            |

Ajouter la possibilité de programmer une suspension et sa date de reprise.

## **Configuration de la distribution**

**Distribution des cadeaux**

Autoriser les nouvelles attributions

**Limitation temporaire**

Appliquer une restriction pendant une période définie

Les coffrets et cadeaux déjà acquis restent accessibles, indépendamment de ces paramètres.

En cas de suspension globale ou d'absence de cadeaux éligibles, conserver les cycles validés en attente d'attribution pour que les efforts de l'utilisateur ne soient pas perdus. Le traitement de ces cycles doit rester soumis aux limites de distribution configurées.

## **9. Cycle de vie d'un coffret**

| État                      | Visible dans l'application  | Nouveaux cadeaux distribuables |
| ------------------------- | --------------------------- | ------------------------------ |
| Brouillon                 | Non                         | Non                            |
| Publié, jamais découvert  | Non                         | Oui                            |
| Publié, découvert         | Oui, pour ses propriétaires | Oui                            |
| Distribution suspendue    | Oui, pour ses propriétaires | Non                            |
| Désactivé, jamais utilisé | Non                         | Non                            |

Un coffret est considéré comme utilisé dès lors qu'au moins un de ses cadeaux a été attribué, même si celui-ci n'a pas encore été ouvert.

Une fois utilisé :

- Interdire sa suppression définitive.
- Interdire toute suppression destructive de ses cadeaux.
- Autoriser la suspension de sa distribution.
- Préserver les collections existantes.
- Protéger l'intégrité du rappel complet.

Pour la première version, figer la composition d'un coffret après sa première attribution. Prévoir ultérieurement un système de versions pour enrichir les coffrets publiés sans casser les collections existantes.

## **10. Authentification et autorisation des administrateurs**

Les administrateurs utilisent Supabase Auth, comme les utilisateurs de l'application.

Mettre en place deux rôles au minimum :

```
type UserRole = 'user' | 'admin';
```

Réutiliser le système de rôles existant s'il est sécurisé. Sinon, créer une structure de rôles dédiée et contrôlée côté serveur.

### **Exigences de sécurité**

- Un utilisateur standard ne peut pas accéder au back-office.
- Un administrateur doit être authentifié pour accéder à toutes les pages protégées.
- Vérifier le rôle côté serveur pour chaque opération administrative.
- Aucun utilisateur ne doit pouvoir modifier son propre rôle.
- Ne jamais faire confiance à un rôle stocké uniquement dans le client ou dans des métadonnées modifiables par l'utilisateur.
- Interdire l'inscription publique en tant qu'administrateur.
- Protéger les secrets Supabase et les clés privilégiées.
- Ne jamais exposer une clé `service_role` dans Expo ou dans le navigateur.

Mettre en place des politiques Row Level Security (RLS) sur les tables concernées.

| Ressource               | Utilisateur standard                            | Administrateur                   |
| ----------------------- | ----------------------------------------------- | -------------------------------- |
| Catalogue complet       | Non                                             | Lecture                          |
| Coffrets non découverts | Non                                             | Lecture et gestion               |
| Coffrets découverts     | Lecture personnelle                             | Gestion                          |
| Cadeaux non acquis      | Non                                             | Lecture et gestion               |
| Cadeaux acquis          | Lecture personnelle                             | Lecture                          |
| Attribution de cadeaux  | Fonction serveur uniquement                     | Fonction serveur uniquement      |
| Configuration           | Accès limité aux paramètres publics nécessaires | Gestion                          |
| Rôles                   | Aucune modification                             | Gestion privilégiée et sécurisée |

La confidentialité des coffrets et cadeaux non découverts doit être assurée au niveau de l'API et de la base de données, et non uniquement en les masquant dans l'interface.

## **11. Journalisation et audit**

Conserver un historique des actions administratives importantes :

- Création d'un coffret.
- Publication.
- Modification.
- Suspension.
- Réactivation.
- Désactivation.
- Modification des paramètres de distribution.

Pour chaque action, enregistrer l'administrateur, la date, l'entité concernée et les changements effectués.

## **12. Préparation de l'internationalisation**

Même si le MVP est initialement en français, prévoir une architecture compatible avec :

- Français.
- Anglais.
- Arabe.
- Autres langues ultérieurement.

Distinguer les contenus spirituels traduisibles des données métier.

Les cadeaux et coffrets doivent conserver leur identité indépendamment de la langue de consultation.

## **13. Tests et critères d'acceptation**

Tester notamment les scénarios suivants :

- Trois journées complètes déclenchent exactement un cadeau.
- Six journées complètes déclenchent exactement deux cadeaux.
- Une journée incomplète interrompt le cycle.
- Un cadeau ne peut jamais être reçu deux fois.
- Deux requêtes simultanées ne déclenchent pas deux attributions.
- Un coffret vide reste invisible.
- Le premier cadeau révèle automatiquement son coffret.
- L'ordre d'attribution est indépendant de l'ordre pédagogique.
- Les cadeaux non ouverts sont conservés.
- Les cadeaux acquis restent accessibles après suspension.
- Un coffret utilisé ne peut pas être supprimé.
- Une suspension globale bloque les nouvelles attributions.
- La reprise permet de traiter les cycles en attente conformément aux limites définies.
- Un utilisateur standard ne peut pas accéder aux opérations administratives.
- Un utilisateur standard ne peut pas récupérer le catalogue caché via l'API.
- La fonctionnalité fonctionne sans régression sur le suivi des prières existant.

## **14. Livrables attendus**

À la fin de l'implémentation, fournir :

- Les nouveaux écrans intégrés au projet Expo.
- Le back-office Next.js opérationnel.
- Les migrations Supabase.
- Les fonctions serveur et politiques RLS.
- Les tests unitaires et d'intégration.
- La documentation du système d'attribution.
- La procédure sécurisée de création du premier administrateur.
- La configuration des variables d'environnement.
- Les instructions de déploiement.
- La liste des décisions techniques et des éventuelles limitations.

Ne pas inventer de hadiths ou de références religieuses pour alimenter la production. Utiliser des contenus de test clairement identifiés comme tels dans l'environnement de développement.

**Mes recommandations supplémentaires à valider :** le gel de la composition des coffrets déjà utilisés, la conservation des cycles validés pendant les suspensions et l'ajout des favoris. Ce sont des choix que j'ai proposés pour garantir la cohérence et l'évolution de la fonctionnalité, mais que nous n'avions pas encore explicitement arrêtés ensemble.