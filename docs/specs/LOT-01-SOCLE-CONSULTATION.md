# Spec technique — LOT-01 Consultation publique du socle

Statut : validée pour implémentation.

1. **Exigences produit** : PRD v1, R01 (lecture), R02 (catégories), R05 (navigation clavier/téléphone) et R06 (lisibilité sans dépendance exclusive à la couleur). Le visiteur consulte exactement quatre sujets fictifs, ouvre un détail, lit un état commentaires explicitement vide, revient depuis les surfaces introuvables et utilise un lien d’évitement avec un focus visible.

2. **Périmètre** : inclus : stabiliser les fixtures existantes, le repository actuel, la liste et le détail, la page `/topics/[slug]`, l’état commentaires vide, `notFound()` avec retour, le lien d’évitement/focus, le rendu lisible à 375 px, les tests ciblés et les vérifications locales proportionnées. Fichiers attendus : `src/app/page.tsx`, `src/app/topics/[slug]/page.tsx`, `src/app/not-found.tsx`, les composants de consultation existants, les données fictives, les styles existants et les tests E2E/unitaires ciblés.
   
   Exclus strictement : comptes, inscription, connexion, API réelle, variables distantes, médias/téléversement, commentaires actifs, publication/modération, données personnelles réelles, secrets, nouvelle direction graphique. Aucune mise en ligne.

3. **Décisions techniques** : solution directe — conserver les Server Components App Router, les données fictives, `demoTopicRepository`, le modèle `Topic` et les tokens CSS existants. La page charge les données serveur puis rend les templates/composants sans logique réseau supplémentaire. Un slug absent reste géré par `notFound()`. Aucun patron logiciel ni nouvelle dépendance n’est nécessaire : la composition React Atom/Molecule/Organism/Template existante suffit.
   
   Alternative utile écartée : marquer toute l’interface en Client Component ou dupliquer les données dans une couche client. Elle augmenterait le JavaScript et ferait reculer les frontières serveur actuelles. Les catégories restent des données métier et leurs couleurs ne deviennent pas des tokens globaux.

4. **Critères d’acceptation** :
   - `LOT01-AC-01` : la page d’accueil affiche exactement quatre cartes de démonstration et les quatre liens sont accessibles.
   - `LOT01-AC-02` : chaque carte ouvre son détail ; le détail affiche catégorie, titre, auteur fictif et contenu. Preuve : test E2E liste → détail et test d’intégration repository.
   - `LOT01-AC-03` : le détail affiche « Aucun commentaire pour le moment » sans contrôle d’ajout ni donnée fictive de commentaire.
   - `LOT01-AC-04` : Tab depuis l’accueil atteint `Aller au contenu`, Enter déplace le focus sur `#contenu` et conserve l’URL avec l’ancre. Preuve : Playwright.
   - `LOT01-AC-05` : un slug inconnu affiche « Sujet introuvable » et un lien « Revenir aux sujets » vers `/`. Preuve : repository + Playwright.
   - `LOT01-AC-06` : à 375 px, la liste et le détail restent lisibles sans défilement horizontal ni action masquée. Preuve : Playwright avec viewport 375 px.
   - `LOT01-AC-07` : les huit catégories fixes conservent leurs libellés/slugs/couleurs uniques, les sujets restent fictifs et aucune nouvelle dépendance ou variable publique n’est introduite.

5. **Limites et inconnues** : aucune découverte externe et aucune donnée persistante attendue pour ce lot. Les commentaires restent une présentation vide, pas un formulaire ni une API. Une vérification indépendante par Bineta reste nécessaire après les contrôles locaux. Hypothèse réversible : la largeur 375 px est le viewport ciblé ; 320 px n’est pas ajouté comme exigence de stress dans ce lot.

6. **Validation** : lot accepté par l’utilisateur via le brief Haby/Nafy du 2026-12-26. Périmètre limité aux exigences ci-dessus.

7. **Vérification indépendante** : chaque critère sera exécuté localement avec Vitest/Testing Library ou Playwright, puis Bineta devra reprendre les parcours dans son verdict sans modifier le produit. Aucun défaut n’est présumé avant exécution.
