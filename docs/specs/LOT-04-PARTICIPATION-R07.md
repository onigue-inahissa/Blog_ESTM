# LOT-04-PARTICIPATION-R07 — Création de sujets et commentaires

validée pour implémentation

1. **Exigences produit** : PRD v1 R07 principal, R05, R03 et R10.
   - **R07 — Participer.** Reformulation : un membre connecté crée un sujet dans une catégorie existante, puis commente une discussion. Le nom public du membre apparaît sur sa contribution. En cas de refus, le texte saisi reste disponible pour correction, et une nouvelle tentative ne doit pas produire un doublon.
   - **R05 — Naviguer.** Reformulation : formulaires, listes d’erreurs, attentes, succès et reprises restent utilisables au clavier et sur téléphone. Le focus est visible et chaque erreur utile est identifiable en texte.
   - **R03 — Protéger les personnes.** Reformulation : l’auteur est un membre authentifié, mais aucune information privée, aucun mot de passe, aucun jeton et aucune clé technique ne sont exposés au navigateur ou aux composants clients.
   - **R10 — Retrouver les données.** Reformulation : un sujet ou commentaire accepté reste accessible après rechargement depuis une autre visite lorsque l’API le confirme. Aucun contenu masqué n’est présenté publiquement.

2. **Périmètre**
   - Inclus :
     - formulaire de création d’un sujet avec une catégorie parmi les catégories existantes ;
     - `POST /api/v1/topics` envoyé depuis le serveur avec la session membre ;
     - formulaire ou contrôle de commentaire sur le détail d’un sujet ;
     - `POST /api/v1/topics/{topic_id}/comments` envoyé depuis le serveur avec la session membre ;
     - affichage du nom public auteur sur la contribution créée ;
     - rechargement du contenu accepté depuis les routes publiques GET déjà prévues au lot 02 ;
     - après succès confirmé par la réponse API, ne conserver comme brouillon que le texte non publié ; vider le formulaire seulement après confirmation réelle et afficher/naviguer vers le contenu réellement retourné ; ne jamais présenter un contenu optimiste comme publié ni maintenir un ancien brouillon comme preuve de succès ;
     - conservation du texte saisi après refus HTTP, réseau ou validation ;
     - adapter serveur normalisant les mutations et les erreurs ;
     - blocage local de la double soumission et comportement serveur convenu contre le doublon ;
     - états distincts de saisie, validation, attente, succès, refus, conflit ou reprise ;
     - tests Vitest/Testing Library pour états et adapter, puis Playwright avec fixtures fictives ;
     - parcours clavier et rendu à 375 px.
   - Exclusions :
     - R08 inscription ;
     - administration centrale, gestion des droits d’autrui et modération ;
     - modification ou suppression d’un sujet ou d’un commentaire ;
     - médias, upload, traitement vidéo ou route média ;
     - profils privés ou affichage de données personnelles non publiques ;
     - clé technique, variable `NEXT_PUBLIC_*` côté client, JWT ou secret dans le navigateur ;
     - migration de données, données persistantes réelles, comptes réels, mots de passe réels ;
     - mise en ligne, déploiement et ajout de dépendance non nécessaire.
   - Actions non autorisées : aucun appel API/mutation réel, aucune donnée réelle, aucun secret et aucune confirmation de publication fictive ajoutée comme donnée permanente.

3. **Décisions techniques**
   - **Problème** : envoyer une mutation membre depuis Next.js sans déplacer la session ou la validation d’autorisation vers le navigateur.
   - **Solution directe à arrêter avant implémentation** : conserver Server Components par défaut. La composition visuelle reste serveur ; seule une petite frontière client est envisageable pour la saisie et les états interactifs du formulaire.
   - **Mutation retenue** : route handlers Next.js locaux pour les mutations. Ils prennent naturellement la réponse HTTP explicite, le cookie HttpOnly `estm_session`, le CSRF du site et un adapter serveur vers l’API. Une Server Action est écartée parce qu’elle masquera davantage le contrat HTTP 409/429/réseau visé par ce lot.
   - **Alternative utile écartée** : effectuer les mutations depuis un composant client avec `fetch` direct, puisque cela exposerait plus de détails réseau et risquerait de déplacer les cookies, le CSRF ou le jeton hors des fonctions serveur.
   - **Patron éventuel** : adapter serveur derrière les composants. Il traduit les champs confirmés en commande métier, normalise les réponses HTTP et laisse les composants ignorer l’adresse API. Aucun autre patron logiciel n’est nécessaire sans comportement supplémentaire confirmé.
   - **Contrat confirmé** : sujet `title`, `body`, `category_id`; commentaire `body`, `parent_id` optionnel. Les créations réussissent avec `201` et exposent `author.display_name`. Le client utilise les identifiants API numériques comme identifiant technique confirmé.
   - **Idempotence retenue** : chaque `POST` sujet/commentaire porte l’en-tête `Idempotency-Key`. Une clé UUID est créée une seule fois par opération de formulaire et réutilisée exactement lors d’une reprise après timeout/réponse réseau incomplète. Toute modification du payload crée une nouvelle opération et donc une nouvelle clé. Un nouveau brouillon explicitement demandé comme nouvelle création crée aussi une nouvelle clé. L’interface ne conserve aucune clé de contenu dans un stockage navigateur persistant.
   - **Serveur/API retenu** : le serveur/API doit conserver atomiquement clé, résultat et payload, rejouer le même résultat pour la même clé+payload, retourner `409 Conflict` si la clé est déjà associée à un payload différent, et protéger la création concurrente par une contrainte atomique. Cette garantie est obligatoire côté API/backend; elle ne peut pas être remplacée par une Map, un cache ou un stockage frontend local. Si le backend n’est pas dans ce dépôt, le frontend fournit la clé, les états et les tests, tandis que le backend reste une limite de lot explicitement vérifiable par Bineta.
   - **Catégories** : la catégorie sélectionnée doit provenir de `GET /api/v1/categories`, pas d’une liste privée ou d’une valeur arbitraire. Le formulaire conserve l’identifiant ou le champ confirmé de la catégorie uniquement jusqu’à validation de la réponse.
   - **Auteur public** : la contribution affiche uniquement le nom public confirmé par la session/API. Aucun email, identifiant privé, mot de passe ou profil privé n’est ajouté au modèle de vue.
   - **Double soumission** : le formulaire garde un statut unique (`idle|submitting|success|error|conflict|retryable`) et un verrou local synchrone sur le formulaire. Plusieurs activations ne déclenchent qu’une commande. Le verrou n’est pas une preuve de persistance serveur.
   - **Authentification** : `estm_session` reste le cookie HttpOnly existant. Le route handler lit ce cookie et réutilise `src/features/auth/auth-repository.ts`. Si le mécanisme distant exige un Bearer lors de l’absence de cookie, `Authorization: Bearer <token>` reste confirmé côté serveur; le Bearer ne doit jamais devenir une variable publique ni quitter le serveur. Aucun CSRF classique n’est ajouté lorsque l’appel Bearer ne passe pas par un cookie navigateur. Comme les mutations actuelles utilisent aussi un cookie site, elles conservent l’origine/`X-ESTM-CSRF` et le `SameSite` adapté au lieu de supprimer la défense existante.
   - **Rechargement** : après succès confirmé, le sujet ou le commentaire est rechargé via le repository public associé à son identifiant confirmé. Aucun contenu local fictif n’est conservé comme preuve de publication.
   - **Erreurs HTTP** :
     - `401` : session absente/expirée ; expliquer la reconnexion sans publier.
     - `403` : droit ou autorisation refusée ; expliquer sans révéler de règle interne.
     - `404` : sujet ou commentaire cible introuvable ; proposer un retour à la liste ou une reprise de sujet.
     - `422` : saisie rejetée ; relier une explication utile au champ confirmé et conserver le texte.
     - `429` : informer qu’une reprise est temporairement indisponible ; respecter un délai officiel si confirmé, sinon aucun délai inventé.
     - `500`, `502`, `503` : panne ou indisponibilité distincte ; conserver le texte et permettre une nouvelle tentative.
     - réseau : distinguer une coupure ou timeout sans réponse HTTP ; ne pas confirmer un succès.
   - **Sécurité** : `ESTM_BLOG_API_URL` reste côté serveur. `ESTM_BLOG_API_KEY`, si elle existe, reste réservée aux opérations techniques prévues et ne doit jamais être combinée au cookie/session membre ni publiée côté client.
   - **Données** : aucune catégorie, sujet, commentaire, compte ou nom réel n’est ajouté par ce lot documentaire. Les tests utilisent des fixtures fictives uniquement.
   - **Backend** : aucune migration, aucun modèle persistant ou route backend n’est créé dans ce dépôt frontend. Vérifier middleware/auth/routes/models/migrations avant toute modification. Si aucune implémentation backend/migration n’existe, fournir uniquement le client/adapter Next.js, la gestion centralisée des clés en mémoire, les UI/états/tests; l’enregistrement atomique et le `409` restent une limite côté API backend hors dépôt.

4. **Critères d’acceptation**
   - `LOT04-AC-01 — Formulaire création accessible` : condition : un membre ouvre le formulaire de création sans données réelles. Action : parcourir les catégories et les champs au clavier. Résultat : les libellés, catégories existantes, catégorie courante, erreurs associées, focus visible et ordre des contrôles sont compréhensibles ; aucune donnée réelle ni champ non confirmé n’est affiché. Preuve prévue : Vitest/Testing Library des rôles/noms puis Playwright clavier.
   - `LOT04-AC-02 — Création nominale` : condition : une session fictive valide, des catégories fictives validées et une réponse POST fictive réussie sont disponibles. Action : saisir un sujet valide et choisir une catégorie existante. Résultat : une seule demande est lancée, le succès est confirmé uniquement après réponse, puis le sujet accepté est rechargé depuis son identifiant confirmé et présente l’auteur public fictif. Preuve prévue : test de commande/adapter plus Playwright de la chaîne formulaire/success/reload.
   - `LOT04-AC-03 — Refus 422 avec conservation` : condition : `POST /api/v1/topics` simulé retourne `422` après une saisie. Action : corriger puis resoumettre. Résultat : le texte et la catégorie restent disponibles, les erreurs sont liées aux champs confirmés si possible, aucun sujet n’est annoncé publié et le contenu reste éditable. Preuve prévue : Vitest/Testing Library puis Playwright avec corps fictif conforme au contrat futur.
   - `LOT04-AC-04 — Double soumission création` : condition : une première création fictive est en attente. Action : activer plusieurs fois le bouton ou son équivalent clavier. Résultat : une seule commande est déclenchée ou les demandes suivantes sont sans effet ; l’attente est textuelle et le formulaire retrouve une sortie stable après succès ou erreur. Preuve prévue : test Playwright double-clic/Entrée avec compteur de demandes simulées.
   - `LOT04-AC-05 — Idempotence création à confirmer` : condition : le contrat confirme un mécanisme exact d’idempotence. Action : rejouer une même soumission après réponse retardée, timeout ou nouvelle tentative. Résultat : l’API accepte un seul sujet et les réponses rejouées ne produisent pas de duplication ; avant confirmation du contrat, aucun mécanisme exact n’est implémenté ni affirmé. Preuve prévue : tests adapter/API simulée selon le contrat validé puis Playwright de reprise.
   - `LOT04-AC-05a — Reprise sujet/commentaire` : condition : une opération contient un payload inchangé et une première réponse est retardée ou absente. Action : reprendre la soumission. Résultat : le même `Idempotency-Key` est envoyé, avec le même payload, et une seule création est observée côté API simulée. Modifier le contenu crée une nouvelle clé. Preuve : test ciblé Vitest de génération/réutilisation et compteur de requêtes.
   - `LOT04-AC-05b — Conflit clé/payload` : condition : l’API simulée reçoit une clé déjà enregistrée avec un autre payload. Action : tenter la soumission modifiée. Résultat : `409 Conflict` produit un état explicite sans écraser le brouillon ni prétendre à un succès. Une nouvelle opération explicite est nécessaire pour obtenir une nouvelle clé. Preuve : test Vitest adapter/UI 409.
   - `LOT04-AC-05c — Concurrence locale` : condition : deux activations synchrones ou clavier/pointeur visent la même opération. Action : soumettre. Résultat : une seule demande est créée et les autres activations sont ignorées jusqu’à une sortie stable. Preuve : test Vitest compteur plus états.
   - `LOT04-AC-06 — Commentaire nominal` : condition : un sujet fictif confirmé est ouvert avec une session membre fictive valide. Action : saisir un commentaire et soumettre. Résultat : une seule soumission est lancée, puis le commentaire accepté est rechargé dans la discussion avec le nom public de l’auteur fictif ; aucun email ni donnée privée n’apparaît. Preuve prévue : test adapter puis Playwright détail/commentaire/reload.
   - `LOT04-AC-07 — Refus commentaire avec conservation` : condition : `POST /api/v1/topics/{topic_id}/comments` simulé retourne `422`, `403`, `404` ou une indisponibilité. Action : tenter le commentaire puis revenir ou corriger. Résultat : le texte reste disponible après refus, l’erreur est expliquée et le sujet reste visible ; aucune publication fictive n’est ajoutée. Preuve prévue : tableaux Vitest/Playwright avec codes simulés.
   - `LOT04-AC-08 — Double soumission commentaire` : condition : un commentaire fictif est en attente. Action : double-clic ou seconde activation clavier. Résultat : une seule mutation est lancée ou les répétitions sont neutralisées, avec attente puis succès sans doublon ou erreur avec texte conservé. Preuve prévue : Playwright compteur de mutations simulées.
   - `LOT04-AC-09 — HTTP 401/403/404` : condition : une mutation simule `401`, `403` ou `404`. Action : soumettre ou commenter. Résultat : `401` propose une reconnexion, `403` explique un refus de droit, `404` indique que la cible a disparu ; chaque texte conserve le contenu utile et n’annonce aucun succès. Preuve prévue : tableaux Vitest/Testing Library puis Playwright.
   - `LOT04-AC-10 — HTTP 429/500/502/503/réseau` : condition : une mutation retourne `429`, `500`, `502`, `503` ou échoue réseau. Action : reprendre après la cause. Résultat : chaque cas a un état distinct, le texte reste disponible et aucune publication n’est affirmée ; la reprise devient possible sans en inventer les délais. Preuve prévue : tableau Vitest des réponses/rejets puis Playwright sur au moins une panne de chaque famille.
   - `LOT04-AC-11 — Rechargement/restauration du contenu publié` : condition : une création ou un commentaire fictif est accepté et la page est rechargée. Action : naviguer hors de la page puis revenir, puis recharger. Résultat : uniquement le contenu réellement retourné par l’API est visible, avec auteur public et catégorie ou sujet confirmés ; aucun contenu optimiste non accepté ne devient persistant. Preuve prévue : Playwright avec API simulée de lecture/écriture puis rechargement.
   - `LOT04-AC-12 — Refus puis récupération` : condition : une mutation échoue puis une nouvelle tentative simulée réussit avec les données corrigées. Action : corriger la saisie ou attendre la reprise, puis soumettre. Résultat : le texte de départ n’est pas perdu sans raison, aucune saisie précédente ne crée un second sujet/commentaire, et le succès conserve le nouvel état publié. Preuve prévue : Vitest de transitions d’état plus Playwright reprise.
   - `LOT04-AC-13 — Clavier` : condition : formulaire sujet/commentaire rendu avec erreurs ou succès. Action : naviguer avec Tab, Shift+Tab, Entrée/Espace et parcourir les messages. Résultat : l’action, les champs, les erreurs et les liens de reprise ont un ordre logique ; après succès, le focus revient utilement sur le contenu ou un titre annoncé ; aucun contrôle disparaît sans alternative. Preuve prévue : Playwright clavier et inspection du focus.
   - `LOT04-AC-14 — 375 px` : condition : états saisie, attente, 422, 429, panne, succès et texte conservé sont rendus à 375 px. Action : parcourir les formulaires au clavier et au pointeur disponible. Résultat : aucun défilement horizontal ni action masquée, les catégories restent sélectionnables, les erreurs sont lisibles et les boutons restent utilisables. Preuve prévue : Playwright 375 px largeur/focus/ordre.
   - `LOT04-AC-15 — Pas de fuite sensible` : condition : les tests utilisent uniquement des fixtures fictives. Action : inspecter DOM, JavaScript client, stockage navigateur, URL, logs et réseau simulé. Résultat : aucune donnée réelle, clé, mot de passe, jeton membre ou variable `NEXT_PUBLIC_*` sensible n’apparaît. Preuve prévue : assertions ciblées, recherche du dépôt limitée au lot et inspection Playwright.

5. **Limites et inconnues**
   - **État du dépôt lors de cette mise à jour** : le dépôt est un frontend Next.js; aucun middleware de mutation, route backend applicative, modèle, migration ou mécanisme persistant d’API n’est présent pour la publication. Le frontend ajoute les route handlers Next.js locaux, l’adapter serveur, les clés en mémoire de formulaire et les tests. L’enregistrement atomique clé/résultat/payload, le retour `409 Conflict` exact et la contrainte concurrente restent à implémenter ou vérifier côté API backend hors dépôt.
   - **Arbitrages bloquants** : avant implémentation, confirmer depuis OpenAPI/Swagger la forme exacte des champs create/topic/comment, les statuts de succès, les erreurs structurées, les cookies/CSRF applicables et le mécanisme d’idempotence.
   - **Absence de contrat technique** : le dépôt ne contient actuellement aucun fichier OpenAPI/Swagger visible. Les noms de champ, le format réponse, le champ identité auteur, le format catégorie et toute clé de déduplication restent inconnus.
   - **Hypothèses réversibles** : la catégorie est confirmée par la liste publique ; la session membre vient du lot 03 ; la publication garde l’identifiant API dans les liens/retours ; les tests peuvent utiliser des fixtures fictives.
   - **Risques** : double publication avant confirmation d’une clé d’idempotence ; conservation locale trompeuse d’un succès non confirmé ; exposition du jeton dans une frontière client ; champ inventé dans l’adapter.
   - **Retour arrière** : retirer ou désactiver les contrôles de mutation en conservant les lectures publiques existantes et les composants sans appel actif. Ne pas supprimer les données publiques ni migrer les fixtures vers des données réelles.
   - **Limite de preuve** : cette spec ne contient aucune preuve observée. Les preuves listées sont prévues avant implémentation et doivent être produites puis examinées indépendamment.

6. **Validation**
   - Responsable : l’utilisateur a validé le lot pour implémentation.
   - Date : 2026-12-26.
   - Périmètre de validation : uniquement R07 principal, R05, R03 et R10, les routes `POST /api/v1/topics` et `POST /api/v1/topics/{topic_id}/comments`, les états, l’adapter serveur, les fixtures fictives et les tests prévus.
   - Aucun arbitrage ni implémentation ne doit commencer tant que cette spec reste « brouillon — à valider ». Le besoin R07 peut être validé séparément de la confirmation technique OpenAPI absente, mais les deux blocs doivent être résolus avant développement.

7. **Vérification indépendante**
   - **Preuve locale du frontend** : implémentation présente; tests unitaires ciblés participation 29 verts, suite Vitest 72 verts, architecture/configuration/trois contrôles verts, typecheck vert, build vert, E2E 10 verts. Cette preuve ne remplace pas la vérification indépendante de Bineta ni celle du backend API.
   - `LOT04-AC-01` : prévu — test Vitest/Testing Library puis Playwright clavier ; validation humaine/Bineta seulement après implémentation — vérifier les noms, associations et l’ordre du focus.
   - `LOT04-AC-02` : prévu — tests adapter/formulaire + compteur de demandes ; validation humaine/Bineta — confirmer un seul succès publié et son rechargement réel simulé.
   - `LOT04-AC-03` : prévu — fixture 422 fictive ; validation humaine/Bineta — vérifier la conservation du texte, les erreurs liées et l’absence de faux succès.
   - `LOT04-AC-04` : prévu — Playwright double-clic/Entrée ; validation humaine/Bineta — confirmer une mutation unique ou des répétitions neutralisées.
   - `LOT04-AC-05` : prévu — tests après confirmation du mécanisme officiel ; validation humaine/Bineta — confirmer qu’une reprise ne crée qu’une seule contribution. Tant que le contrat manque, aucun verdict technique n’est possible.
   - `LOT04-AC-06` : prévu — adapter + Playwright commentaire/reload ; validation humaine/Bineta — confirmer nom public et absence de données privées.
   - `LOT04-AC-07` : prévu — fixtures 422/403/404/panne ; validation humaine/Bineta — vérifier conservation et retour distinct.
   - `LOT04-AC-08` : prévu — compteur de mutations Playwright ; validation humaine/Bineta — confirmer l’absence de doublon fictif.
   - `LOT04-AC-09` : prévu — tableaux 401/403/404 ; validation humaine/Bineta — vérifier reconnexion, droit, cible introuvable et aucune publication.
   - `LOT04-AC-10` : prévu — tableaux 429/500/502/503/réseau ; validation humaine/Bineta — confirmer les distinctions et la reprise.
   - `LOT04-AC-11` : prévu — lecture/écriture simulée puis rechargement ; validation humaine/Bineta — confirmer que seul le contenu accepté persiste.
   - `LOT04-AC-12` : prévu — Vitest des transitions + Playwright reprise ; validation humaine/Bineta — vérifier conservation puis succès unique.
   - `LOT04-AC-13` : prévu — Playwright clavier/focus ; validation humaine/Bineta — rejouer tous les états sans perte de focus utile.
   - `LOT04-AC-14` : prévu — Playwright 375 px, largeurs, clavier ; validation humaine/Bineta — vérifier redistribution sans défilement horizontal ni action masquée.
   - `LOT04-AC-15` : prévu — inspection DOM/réseau/logs/tests ; validation humaine/Bineta — confirmer aucune donnée réelle ni clé/secret.
   - Limite de cette vérification indépendante : aucune preuve n’est observée dans ce brouillon et aucune validation Bineta n’est enregistrée avant implémentation. Une preuve absente ou bloquée reste une limite, pas un défaut présumé.
