Statut : validée pour implémentation.

1. **Exigences produit**
   - PRD : [Blog ESTM](../PRD.md), version R01–R10.
   - Lot LOT-08 : appliquer une identité institutionnelle moderne ESTM aux parcours existants sans modifier leur comportement fonctionnel.

2. **Périmètre**
   - Inclus : CSS global, tokens, layout, accueil, catégories, cartes, détail, commentaires, formulaires, connexion, inscription, création de sujet, médias, chargement, erreur/not found.
   - Inclus seulement si nécessaire : modification minimale de métadonnées de présentation non logique.
   - Exclu : routes, endpoints, authentification, API, validation métier, données, permissions, migrations et ajout de dépendance externe.
   - Fichiers CSS ciblés du dépôt ; aucun accès aux données ni nouveau composant logique requis.

3. **Décisions techniques**
   - Solution directe : centraliser les décisions visuelles dans `src/styles/tokens.css`, puis remplacer les usages locaux arbitraires par des tokens CSS.
   - Alternative utile écartée : nouveau thème ou bibliothèques de composants ; trop large pour un lot CSS et aucune dépendance nécessaire.
   - Patron : aucun nouveau patron logiciel. Atomic Design reste un modèle de composition existant ; les composants restent inchangés.
   - Direction visuelle validée : bleus institutionnels `#18428a`, verts `#26693d/#427d55/#00903e`, blanc, typographie système Roboto-like, inspiration moderne institutionnelle discrète.
   - Référence uniquement : `https://www.estm.sn`; ne pas copier son CSS ni ses assets.
   - La couleur dynamique des catégories reste portée par `--category-color` depuis les données métier.

4. **Critères d’acceptation**
   - AC-01 : chaque surface partagée utilise des tokens de couleur, typographie, espace, rayon, ombre ou mouvement.
   - AC-02 : l’en-tête institutionnel discret, le compte, la navigation catégories et les cartes restent lisibles et cohérents.
   - AC-03 : les écrans login/signup/création/détail/commentaires utilisent des formulaires natifs accessibles, focus visibles et retours d’erreur visibles.
   - AC-04 : aucun débordement horizontal à 320 px, 375 px et desktop sur les parcours testés.
   - AC-05 : les couleurs principales conservent un contraste minimal utilisable : texte normal sur surfaces claires et blanc sur bleus/verts institutionnels.
   - AC-06 : aucun changement de route, endpoint, API, auth, validation ou données.
   - AC-07 : les états loading, error, empty, media unavailable et not found restent perceptibles et reprennent dans la mise en page.
   - AC-08 : les checks agent, architecture, lint, typage, tests unitaires, build et E2E passent dans l’environnement disponible.

5. **Limites et inconnues**
   - L’apparence exacte du site ESTM externe n’est pas codifiée ligne par ligne ; ce lot applique une réinterprétation institutionnelle discrète.
   - Les médias ne sont pas activés ; seul leur état visuel est concerné.
   - Les fonts externes ne sont pas ajoutées ; `system-ui`, Segoe UI et la famille Roboto-like locale suffisent.
   - Retour arrière : revenir à la version CSS précédente sans changement fonctionnel.

6. **Validation**
   - Validé par : demande LOT-08 explicitement acceptée dans ce contexte.
   - Date : 2026-12-28.
   - Périmètre : CSS/tokens/metadata non-logique uniquement.

7. **Vérification indépendante**
   - AC-01 à AC-07 : preuves locales à confirmer par le bilan E2E/commandes de Haby, puis vérification indépendante par Bineta.
   - AC-08 : résultat à confirmer après exécution locale des commandes.
