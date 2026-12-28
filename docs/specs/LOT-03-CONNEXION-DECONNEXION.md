# LOT-03 — Connexion et déconnexion des membres

Statut : validée pour implémentation

1. **Exigences produit** : PRD v1 R04/R05/R03.
   - **R04 — Se connecter.** Reformulation : depuis le site, un membre saisit ses identifiants puis retrouve la page demandée avant sa connexion. La navigation présente son compte courant et permet la déconnexion. Après déconnexion ou expiration, une nouvelle connexion est nécessaire pour écrire.
   - **R04 — Compte courant.** Reformulation : le site doit afficher l’identité publique du membre uniquement après une vérification de session réussie. Une session absente, expirée ou refusée ne doit pas être présentée comme connectée.
   - **R05 — Naviguer.** Reformulation : la page de connexion et ses états restent utilisables au clavier et sur téléphone. Une soumission vide, des identifiants invalides, une attente, une erreur de service et une reprise disposent de retours visibles et distincts.
   - **R03 — Protéger les personnes.** Reformulation : les identifiants, le mot de passe, le jeton de membre et toute information privée restent hors du navigateur JavaScript, des variables `NEXT_PUBLIC_*`, des journaux et des données réelles du dépôt.

2. **Périmètre**
   - Inclus :
     - formulaire de connexion accessible présenté sur le domaine du site ;
     - champs adresse de connexion et mot de passe masqué avec libellés et erreurs associées ;
     - `POST /api/v1/auth/login` pour authentifier le membre ;
     - `GET /api/v1/auth/me` pour vérifier ou récupérer le compte courant ;
     - `POST /api/v1/auth/logout` pour invalider la session ;
     - cookie de session `HttpOnly`, `Secure` en HTTPS et `SameSite` adapté au fonctionnement réel du site/API ;
     - protection des mutations contre les requêtes intersites selon le mécanisme confirmé du contrat ;
     - compte courant visible dans la navigation lorsque la session est valide ;
     - déconnexion depuis la navigation ou une action autorisée du lot ;
     - redirection vers la page demandée après une connexion réussie, sans redirection externe ;
     - traitement d’une expiration ou d’un `401` avec reprise par une nouvelle connexion ;
     - états utilement distincts : inattentif, soumission, invalide, service indisponible, connecté, expiré et déconnecté ;
     - états protégés éventuels : une page privée déjà prévue redirige vers la connexion avec conservation de la destination ;
     - tests Vitest/Testing Library pour les états proches du composant et de l’adapter, puis Playwright pour les parcours navigateur avec fixtures fictives.
   - Surfaces attendues, à confirmer avant implémentation : une route de connexion App Router, des composants de formulaire/navigation, une frontière serveur pour la session et un repository ou adapter d’identité. Ces emplacements ne constituent pas une décision ni une migration avant validation.
   - Exclusions :
     - inscription et confirmation de compte ;
     - création, modification ou suppression de compte ;
     - publication, commentaires, médias et téléversement ;
     - modération, administration centrale et gestion des droits d’autrui ;
     - toute nouvelle API publique distante autre que les trois routes de session nommées ci-dessus ;
     - clés techniques, donnée personnelle réelle, mot de passe réel ou secret ;
     - variables `NEXT_PUBLIC_*`, journalisation de jeton ou exposition du jeton au client ;
     - mise en ligne, migration de données et nouvelles données persistantes.
   - Actions non autorisées : aucune implémentation de remplacement, aucune appel API authentifié dans cette tâche documentaire, aucune création de données réelles, aucun ajout de fallback permanent vers une session fictive.

3. **Décisions techniques**
   - **Solution directe à envisager** : conserver Next.js App Router avec des composants serveur par défaut. La page de connexion peut être serveur ou statique selon les besoins browser réels, tandis que seul le formulaire interactif serait un composant client si Next.js utilise un formulaire navigateur.
   - **Mécanisme de mutation à arbitrer** : le socle autorise à l’implémentation future soit des Server Actions, soit des route handlers Next.js. Aucun choix définitif n’est posé par cette spec. Server Action serait la solution directe si le contrat Next.js confirmé accepte naturellement une action serveur avec formulaire et gestion du cookie ; un route handler serait utile si le contrat exige une réponse HTTP explicite, des réponses de redirection maîtrisées ou des échanges avec une origine/API distincte.
   - **Alternative utile écartée** : consulter `login`, `me` ou `logout` depuis un composant client ou conserver le résultat Bearer dans `localStorage`, une mémoire React globale ou une variable publique. Cette solution exposerait inutilement des informations sensibles et romprait la convention du cookie côté serveur.
   - **Frontière de données** : un repository ou adapter futur doit isoler les appels HTTP côté serveur. Les composants ne connaissent ni adresse API ni jeton. Les données membres validées restent côté serveur et seules les propriétés publiques nécessaires à la navigation sont envoyées au rendu.
   - **Session** : garder le token ou jeton de membre côté serveur et l’associer à un cookie de session nommé uniquement selon le contrat confirmé. Le cookie doit être `HttpOnly`, `Secure` sous HTTPS et `SameSite` adapté à l’origine réelle. Aucun jeton n’est lu ou écrit par JavaScript client.
   - **Configuration** : `ESTM_BLOG_API_URL` reste côté serveur. Une clé `ESTM_BLOG_API_KEY` éventuelle ne représente jamais le membre, ne peut pas signer une session membre et ne doit jamais être combinée au token membre ni être utilisée par une variable publique.
   - **CSRF** : les mutations du membre doivent être protégées contre les requêtes intersites. Le mécanisme exact — cookie CSRF, en-tête custom, SameSite renforcé, validation d’origine ou combinaison — est inconnu et doit être confirmé avec le contrat réel avant implémentation. Une hypothèse vérifiable devra être réversible.
   - **Contrat exact non confirmé** : les champs d’entrée de login, les noms des champs de réponse, la forme de `me`, le format de session, le statut de succès, l’emplacement du cookie, les noms de cookie et les réponses HTTP exactes ne sont pas confirmés par cette tâche. Aucun champ ou corps n’est affirmé ici comme certain.
   - **Origine/cookies/CSRF non confirmés** : l’origine du navigateur, l’origine API, les domaines autorisés, l’attribut `Domain`, le mode proxy éventuel et le mécanisme CSRF restent à vérifier. Les décisions sur le cookie restent hypothèses réversibles jusqu’à confirmation.
   - **Erreurs HTTP** :
     - `401` : session absente ou expirée ; revenir à une connexion nécessaire sans conserver de données privées.
     - `403` : session reconnue mais action ou ressource refusée ; expliquer l’absence de droit sans exposer les règles internes.
     - `422` : saisie rejetée ; relier une explication utile au champ concerné lorsqu’un champ est identifiable par le contrat.
     - `429` : attendre avant nouvelle tentative ; désactiver temporairement la soumission et annoncer la reprise sans charger le bouton indéfiniment.
     - `500`, `502`, `503` : panne ou indisponibilité distincte ; conserver les identifiants déjà saisis si possible sans persister le mot de passe, proposer une nouvelle tentative.
     - erreurs réseau : afficher une panne vérifiable sans simuler une connexion réussie ;
     - aucune erreur ne doit remplacer le formulaire par une fausse confirmation.
   - **Expiration** : un `401` sur une action ou un appel privé déclenche l’invalidation locale de l’affichage membre et une redirection vers `/login` avec une destination demandée sûre.
   - **Protection d’une page privée** : si une route du périmètre futur exige une session, la vérification doit rester côté serveur avant rendu privé. Aucun garde côté client seul n’est suffisant.
   - **Fixture fictive** : toute simulation utilise des adresses, mots de passe et identités clairement fictives, par exemple `membre@fictif.local` et `MotDePasse-Test-123`, uniquement dans les tests. Aucun appel API authentifié ni donnée réelle n’est effectué pour cette spec.

4. **Critères d’acceptation**
   - `LOT03-AC-01 — Champs accessibles` : condition : la page de connexion est rendue. Action : parcourir avec le clavier et les technologies d’assistance disponibles. Résultat : les champs adresse et mot de passe ont des libellés accessibles, le mot de passe est masqué, les messages sont associés aux champs et l’ordre du focus est cohérent. Preuve : test Vitest/Testing Library sur les rôles, noms et associations, puis Playwright au clavier.
   - `LOT03-AC-02 — Soumission vide` : condition : l’utilisateur ouvre `/login` et soumet sans remplir les champs. Action : déclencher la soumission. Résultat : les champs requis sont identifiés, les erreurs sont textuelles, le focus revient utilement sur la première erreur et aucune requête de connexion n’est prétendue réussie. Preuve : Vitest/Testing Library puis Playwright.
   - `LOT03-AC-03 — Identifiants invalides 422/401` : condition : une fixture fictive est refusée par login et le contrat simulé confirme `401` ou `422`. Action : soumettre. Résultat : l’interface reste sur la connexion, affiche une erreur utile sans divulguer les secrets ni détail interne, conserve la saisie adressée à la reprise sans conserver le mot de passe et n’affiche aucun membre comme connecté. Preuve : tableaux Vitest/Playwright avec fixtures HTTP fictives.
   - `LOT03-AC-04 — Attente de soumission` : condition : une connexion fictive reste en attente. Action : soumettre une fois. Résultat : un état de chargement textuel apparaît, la double soumission est empêchée ou devient sans effet, puis succès ou erreur remplace l’attente sans laisser une soumission bloquée. Preuve : Vitest/Testing Library et Playwright avec réponse retardée.
   - `LOT03-AC-05 — Connexion et redirection demandée` : condition : une fixture valide répond au login fictif et l’utilisateur arrive depuis une destination interne demandée. Action : se connecter. Résultat : `me` confirme ensuite une identité fictive valide, la navigation présente le compte courant, puis la destination demandée est utilisée sans accepter de redirection externe. Preuve : Vitest du branchement de redirection + Playwright de la chaîne login/me.
   - `LOT03-AC-06 — Destination absente` : condition : un utilisateur ouvre `/login` sans page demandée. Action : se connecter avec une fixture valide. Résultat : une destination interne par défaut sûre est utilisée et aucune URL externe n’est choisie. Preuve : Vitest/Playwright avec redirection.
   - `LOT03-AC-07 — Compte courant` : condition : une session valide est représentée dans une fixture et `/me` répond avec succès. Action : rendre la navigation ou recharger. Résultat : seul le compte confirmé apparaît, son nom ou libellé public est cohérent avec la réponse inconnue confirmée ultérieurement, et une identité fictive absente ne reste pas affichée. Preuve : Vitest du rendu/navigation et Playwright sur rechargement.
   - `LOT03-AC-08 — Déconnexion` : condition : une session membre valide est simulée. Action : appeler le contrôle de déconnexion. Résultat : logout est tenté, le cookie/session est invalidé côté réponse serveur selon le mécanisme confirmé, le compte disparaît de la navigation et une nouvelle action protégée exige une nouvelle connexion. Preuve : Vitest/route handler ou Server Action simulée selon l’implémentation, puis Playwright.
   - `LOT03-AC-09 — Expiration 401` : condition : une route ou session privée répond `401` après expiration simulée. Action : effectuer une navigation ou une action protégée. Résultat : le compte est retiré, l’utilisateur est envoyé vers la connexion avec une destination interne sûre, puis une reconnexion peut restaurer seulement une session réellement confirmée. Preuve : Vitest des états 401 + Playwright avec fixture expirée.
   - `LOT03-AC-10 — HTTP 403` : condition : une fixture authentifiée reçoit `403` sur une action autorisée uniquement selon le contrat simulé. Action : soumettre ou ouvrir la ressource. Résultat : l’absence de droit est expliquée sans déconnexion forcée si la session reste valide, sans révéler de règle serveur ni secret. Preuve : Vitest/Playwright avec fixture 403.
   - `LOT03-AC-11 — HTTP 422` : condition : login ou action protégée retourne `422` avec un corps qui identifie une saisie selon le contrat réel à confirmer. Action : soumettre. Résultat : l’erreur est liée au champ concerné si possible, sinon un message global utile est affiché ; aucune exposition de stack ni de clé. Preuve : Vitest/Testing Library et Playwright avec corps fictif conforme à un contrat provisoire.
   - `LOT03-AC-12 — HTTP 429` : condition : une route renvoie `429`. Action : soumettre ou reprendre. Résultat : une attente est annoncée, une nouvelle tentative ne devient pas immédiatement disponible de façon trompeuse et aucune connexion réussie n’est inventée. Preuve : Vitest/Playwright avec réponse 429 différée.
   - `LOT03-AC-13 — HTTP 500/502/503` : condition : login, me ou logout retourne `500`, `502` ou `503`. Action : charger ou soumettre. Résultat : chaque indisponibilité produit un état explicite de panne, de nouvelle tentative ou de reprise adaptée ; aucune donnée fictive ni session fictive n’est présentée. Preuve : tableau Vitest des réponses + Playwright sur au moins une panne par famille.
   - `LOT03-AC-14 — Erreur réseau` : condition : l’appel login/me/logout échoue sans réponse HTTP. Action : déclencher l’opération. Résultat : une erreur réseau distinguée des erreurs HTTP et des saisies invalides est visible avec possibilité de reprise. Preuve : rejet `fetch` Vitest et interruption réseau Playwright.
   - `LOT03-AC-15 — CSRF des mutations` : condition : login/logout est simulé comme mutation depuis une origine différente ou sans preuve CSRF exigée. Action : soumettre. Résultat : la demande intersite ou non autorisée est refusée selon le mécanisme confirmé, aucun cookie ou session n’est établi, et aucune erreur sensible n’est affichée. Preuve : tests de route/Server Action avec origine/jeton fictif selon le mécanisme choisi.
   - `LOT03-AC-16 — Cookie de session` : condition : une réponse réussie fictive tente d’établir une session. Action : examiner la réponse configurée en environnement local sécurisé. Résultat : le cookie porte `HttpOnly`, `Secure` sous HTTPS et `SameSite` adapté, n’est pas accessible à JavaScript, expire ou est invalidé selon le contrat, et ne contient aucune donnée publique additionnelle. Preuve : test de l’adapter/route et inspection contrôlée du cookie Playwright avec localhost HTTPS ou environnement simulé.
   - `LOT03-AC-17 — Protection de page privée` : condition : une route privée existante ou ajoutée dans un lot ultérieur est ouverte sans session valide. Action : naviguer directement. Résultat : aucun contenu privé n’est rendu, l’utilisateur est redirigé vers la connexion avec une destination interne sûre, puis une session confirmée permet le retour sans boucle. Preuve : Playwright route privée simulée et test serveur du garde.
   - `LOT03-AC-18 — Responsive 375 px` : condition : les états de connexion, erreur, chargement et compte/déconnexion sont utilisés à 375 px. Action : parcourir au clavier. Résultat : aucun défilement horizontal ni action masquée, le focus est visible, les erreurs restent lisibles et les boutons restent utilisables. Preuve : Playwright 375 px avec clavier, focus et calcul des largeurs.
   - `LOT03-AC-19 — Pas de fuite sensible` : condition : une boucle Vitest/Playwright utilise des identifiants fictifs et des réponses success/error. Action : inspecter DOM, JavaScript client, stockage navigateur, URL, logs de test et journaux applicatifs disponibles. Résultat : aucun mot de passe réel, aucun jeton Bearer, aucune clé technique et aucune variable `NEXT_PUBLIC_*` sensible n’apparaît ; aucune donnée personnelle réelle n’est ajoutée. Preuve : assertions de test ciblées, recherche du dépôt limitée au lot, inspection réseau Playwright.

5. **Limites et inconnues**
   - Contrat exact : les champs d’entrée et de sortie de login/me/logout ne sont pas confirmés. Les noms de champ, le format du profil, le type de réponse et les statuts de succès restent à renseigner avant implémentation.
   - Origine/cookies/CSRF : le domaine API, l’origine du site, le partage de domaine, `Domain`, le mode `Secure`, les valeurs `SameSite`, les timeouts et le mécanisme CSRF ne sont pas confirmés.
   - Architecture : le socle ne choisit pas Server Action contre route handler pour ce lot. Le choix reste bloqué sur le contrat HTTP, la réponse de cookie et les contraintes Next.js réelles.
   - Session : les attributs et durées exactes du cookie, la politique de renouvellement et la source de vérité après rechargement doivent être confirmées.
   - Page privée : aucune route protégée précise n’est imposée par cette spec documentaire ; la redirection et le garde seront bornés aux pages qui seront explicitement listées dans la spec validée d’une implémentation.
   - Hypothèses réversibles :
     - `ESTM_BLOG_API_URL` pointe vers l’environnement membre/API approprié confirmé au moment de l’implémentation ;
     - l’accès au compte passe par `GET /api/v1/auth/me` ;
     - le cookie peut être posé ou invalidé uniquement par une réponse serveur et jamais par JS ;
     - une destination locale peut être conservée dans un paramètre ou une URL relative, sans secret ni donnée personnelle ;
     - les tests utilisent des identités fictives et des cookies fictifs.
   - Arbitrage bloquant avant implémentation : confirmer au minimum le contrat login/me/logout, le cookie attendu, l’origine réelle et le mécanisme CSRF.
   - Retour arrière : conserver les composants publics et les fixtures actuels. Une tentative d’authentification peut être retirée ou remplacée par la connexion publique sans migration de données ; les cookies/sessions fictives restent hors du dépôt et de la base de données réelle. Toute implémentation doit pouvoir revenir à l’état sans session sans modifier les routes publiques ni les données de démonstration.
   - Risque principal : simuler une session ou accepter un 401/422 erroné avant confirmation du contrat. Ce risque est limité par les fixtures fictives et l’absence d’appel API réel dans cette tâche.

6. **Validation**
   - Statut : `validée pour implémentation`.
   - Responsable : à renseigner par le valideur humain.
   - Date : à renseigner lors de la validation humaine.
   - Périmètre de validation : uniquement les exigences R04/R05/R03, les trois routes de session, le cookie de session et les protections liées à la connexion/déconnexion décrites dans cette spec.
   - Toute extension ou contradiction avec le PRD reste soumise à arbitrage avant implémentation.

### Corrections validées pour la boucle 1

- Après `401` ou `422` sur login, le mot de passe est effacé mais l’adresse conservée.
- Après `429`, la soumission reste bloquée jusqu’à l’expiration d’un délai issu de `Retry-After` ou d’un délai sûr de 60 secondes ; l’interface annonce les secondes restantes et autorise ensuite une nouvelle tentative.
- Les routes login/me/logout distinguent les erreurs disponibles dans le contrat : `401`, `403`, `500`, `502`, `503` et réseau. Aucun mapping ne présente ces erreurs comme succès.
- `GET /api/auth/me` invalide explicitement `estm_session` et renvoie `401` lorsque `me` retourne `unauthorized`.
- `POST /api/auth/logout` invalide le cookie seulement après succès confirmé ou `401`; `403`, `500`, réseau, `502` et `503` restent des échecs explicites sans redirection ni annonce de succès.

7. **Vérification indépendante**
   - `LOT03-AC-01` : prévu — Vitest/Testing Library des noms et associations puis Playwright au clavier ; validation humaine — observée après implémentation, sans verdict prématuré.
   - `LOT03-AC-02` : prévu — tests de soumission vide et focus ; validation humaine — confirmer l’absence de requête fictivement réussie.
   - `LOT03-AC-03` : prévu — fixtures 401/422 fictives ; validation humaine — vérifier que les identifiants restent sans fuite sensible et que l’utilisateur peut reprendre.
   - `LOT03-AC-04` : prévu — réponses retardées Vitest/Playwright ; validation humaine — confirmer le double-clic bloqué ou sans effet.
   - `LOT03-AC-05` : prévu — Vitest de redirection puis Playwright login/me ; validation humaine — confirmer seulement une destination interne sûre.
   - `LOT03-AC-06` : prévu — redirection par défaut fictive ; validation humaine — confirmer l’absence de destination externe.
   - `LOT03-AC-07` : prévu — fixture me + rendu navigation ; validation humaine — confirmer que seul le compte fictif confirmé apparaît.
   - `LOT03-AC-08` : prévu — test logout fictif et Playwright ; validation humaine — confirmer l’invalidation de session et l’absence du compte.
   - `LOT03-AC-09` : prévu — fixture 401 + redirection ; validation humaine — rejouer expiration puis reconnexion.
   - `LOT03-AC-10` : prévu — fixture 403 ; validation humaine — confirmer l’explication sans exposition interne.
   - `LOT03-AC-11` : prévu — fixture 422 fictive ; validation humaine — vérifier le lien erreur/champ quand le contrat le permet.
   - `LOT03-AC-12` : prévu — fixture 429 et délai ; validation humaine — confirmer le retrait temporaire de l’action trompeuse.
   - `LOT03-AC-13` : prévu — tableau HTTP Vitest + Playwright ; validation humaine — distinguer 500/502/503.
   - `LOT03-AC-14` : prévu — rejet réseau fictif ; validation humaine — confirmer l’erreur et la reprise.
   - `LOT03-AC-15` : prévu — tests origine/CSRF selon mécanisme confirmé ; validation humaine — confirmer le refus sans fuite ni cookie établi.
   - `LOT03-AC-16` : prévu — test réponse/cookie ; validation humaine — vérifier les attributs avec le contexte HTTPS réel ou simulé.
   - `LOT03-AC-17` : prévu — garde serveur + Playwright route privée ; validation humaine — confirmer aucune fuite de contenu avant redirection.
   - `LOT03-AC-18` : prévu — Playwright 375 px, clavier, focus et largeur ; validation humaine — rejouer tous les états sans défilement horizontal.
   - `LOT03-AC-19` : prévu — inspection DOM/réseau/tests ; validation humaine — confirmer l’absence de secret ou donnée réelle.
   - Limite de cette vérification indépendante : aucun verdict n’est enregistré dans cette spec ; Bineta devra préparer une revue indépendante après implémentation et selon les fixtures fictives. Une absence de preuve reste une limite de validation, pas un défaut présumé.
