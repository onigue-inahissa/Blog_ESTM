# LOT-02 — Raccordement API publique

Statut : validée

1. **Exigences produit** : PRD v1.
   - **R01 — Lire.** Reformulation : sans compte, la personne parcourt les sujets publics, ouvre un sujet depuis son lien local et lit ses commentaires. Un lien vers un sujet absent renvoie vers un état introuvable avec un retour à la liste.
   - **R02 — Explorer.** Reformulation : chaque sujet présenté affiche la catégorie correspondante avec son nom et sa couleur. Les catégories sont obtenues avec la liste publique et ne sont pas remplacées silencieusement par une fixture.
   - **R05 — Naviguer.** Reformulation : la liste, le détail et les commentaires restent utilisables au clavier et sur téléphone. L’interface présente des états distincts pour le chargement, une liste vide, une absence de sujet, une panne réseau et des commentaires vides.
   - **R10 — Retrouver les données.** Reformulation : un sujet publié reste accessible après rechargement et depuis une autre visite lorsqu’il est disponible dans l’API. Aucun contenu masqué n’est présenté publiquement ; une panne est signalée sans substituer les sujets fictifs.

2. **Périmètre**
   - Inclus :
     - lecture publique de `GET /api/v1/categories` ;
     - lecture publique de `GET /api/v1/topics` ;
     - lecture publique de `GET /api/v1/topics/{topic_id}` ;
     - lecture publique de `GET /api/v1/topics/{topic_id}/comments` ;
     - appel de ces routes uniquement depuis le serveur Next.js avec `ESTM_BLOG_API_URL` ;
     - remplacement de la lecture directe des fixtures sur les surfaces publiques concernées par un adapter de repository isolant les appels `fetch` ;
     - composants serveur par défaut pour la liste et le détail ;
     - résolution explicite du paramètre local `/topics/[slug]` vers un sujet API lors d’une ouverture directe ;
     - états chargement, liste vide, 404 introuvable, erreur réseau, commentaires vides ;
     - tests Vitest/Testing Library pour l’adapter et ses états, ainsi que Playwright pour les parcours navigateur.
   - Exclus :
     - authentification, inscription, connexion, déconnexion ;
     - publication, commentaires actifs, modification ou suppression ;
     - médias, téléversement, modération, comptes, profils privés ;
     - toute variable `NEXT_PUBLIC_`, tout secret client, jeton de membre, clé technique ou donnée réelle ajoutée ;
     - mise en ligne, migration de données et nouvelles données persistantes ;
     - modification du périmètre graphique au-delà des états nécessaires.

3. **Décisions techniques**
   - **Contrat réel confirmé** : l’API publique observée de production expose les sujets avec `id` mais aucun champ `slug`. Toute résolution locale utilise donc uniquement une correspondance exacte entre le paramètre numérique et `topic_id`; aucun titre ou slug n’est synthétisé. La résolution charge d’abord `GET /api/v1/topics`, puis appelle `GET /api/v1/topics/{topic_id}` uniquement après correspondance unique.
   - **Solution retenue pour la spécification** : conserver Next.js App Router et les Server Components. Ajouter ou faire évoluer un repository isolé qui traduit les réponses publiques API vers les types du domaine (`Category`, `Topic`, `Comment`). Le repository peut faire des appels `fetch` directs ; les composants ne doivent pas connaître les URLs ni les détails HTTP.
   - **Alternative utile écartée** : consulter l’API depuis des composants client ou dupliquer les appels dans plusieurs pages. Cette solution exposerait inutilement la configuration réseau au navigateur et disperserait les erreurs.
   - **Résolution du lien local** : la route locale garde `/topics/[slug]`. Lors d’une ouverture directe, l’adapter doit résoudre le paramètre sans inventer de correspondance :
     1. charger la liste publique seulement si nécessaire puis rechercher une correspondance exacte entre le paramètre et le champ `slug` documenté par la réponse ;
     2. si le contrat confirme que `slug` est absent, rechercher une correspondance exacte entre le paramètre et l’identifiant `topic_id` documenté ;
     3. si le contrat confirme que la liste fournit les deux champs, considérer d’abord une correspondance de `slug`, puis accepter une correspondance d’identifiant exacte seulement si elle provient du même objet ;
     4. si aucune correspondance unique n’est trouvée, rendre 404 ; ne jamais remplacer le sujet manquant par une fixture ;
     5. ne générer aucun lien vers `/topics/{slug}` à partir d’une donnée locale fictive tant que l’objet API n’a pas confirmé son identifiant et son lien.
   - Pour réduire les ambiguïtés, le contrat de repository doit documenter les champs API réels utilisés pour `id`, `slug`, `category`, `author`, `title`, `excerpt`, `body`, `publishedAt` et `commentCount`. Cette résolution est réversible : si l’API fournit un champ slug officiel, elle devient la clé locale directe ; si elle fournit seulement un identifiant, l’adapter doit conserver cet identifiant dans les liens locaux et l’implémentation ne doit pas introduire de slug synthétique.
   - **Fixtures** : `demo-content.ts` et `demoTopicRepository` restent disponibles uniquement pour les recettes automatisées et les tests. Ils ne sont ni un fallback de production, ni une liste de secours lors d’une panne API.
   - **Chargements** : prévoir un état serveur de chargement distinct sur la liste et le détail/commentaires. Un état `loading` ne doit pas présenter de données fictives ni masquer une réponse d’erreur ultérieure.
   - **Contrats, dépendances et configuration** :
     - adresse `ESTM_BLOG_API_URL` lue uniquement côté serveur, sans valeur réelle ni secret dans cette spec ;
     - aucune clé publique : aucune variable `NEXT_PUBLIC_*`, aucune clé API dans le navigateur ;
     - aucune donnée personnelle réelle ; réutiliser les types publics du domaine et publier seulement les auteurs autorisés par le contrat ;
     - ajouter aucune dépendance externe si `fetch` natif suffit ;
     - utiliser une erreur normalisée côté adapter à partir des réponses HTTP lorsque le contrat fournit un corps structuré ; ne pas supprimer le corps utile ni le journaliser avec des secrets ;
     - la configuration doit permettre des tests configurables pour une base API simulée, les réponses HTTP et les coupures réseau.
   - **Erreurs HTTP** :
     - `401`/`403` : ne pas tester ni afficher comme comportements centraux de ce lot public GET, sauf si le contrat réel des routes concernées les prévoit explicitement ;
     - `404` : sujet ou ressource introuvable ; afficher une 404 locale avec retour à la liste ;
     - `422` : pertinent uniquement pour une requête ou un paramètre invalide selon le contrat réel, par exemple une valeur de route mal formée. Ne pas supposer une 422 sur chaque appel public ;
     - `429` : configurer/tester un état « nouvelle tentative plus tard » pour les routes concernées ;
     - `500`, `502`, `503` : configurer/tester des indisponibilités séparées, avec affichage explicite de panne sans données fictives ;
     - erreur réseau : ne masquer aucune coupure DNS, TCP, timeout ou rejet `fetch` ; afficher une erreur réseau vérifiable ;
     - les erreurs doivent être distinguées de l’état liste vide ; elles ne doivent pas être transformées en résultat vide.

4. **Critères d’acceptation**
   - `LOT02-AC-01 — Chargement initial de la liste` : condition : l’utilisateur ouvre `/` pendant une réponse publique valide encore en attente. Action : charger les catégories et les sujets via le repository serveur. Résultat : un état de chargement distinct apparaît, puis les données API réelles remplacent cet état ; aucune fixture n’est affichée en attente ni en secours. Preuve : test Vitest/Testing Library de l’adapter/chargement et Playwright sur la navigation.
   - `LOT02-AC-02 — Liste API et catégories` : condition : `GET /api/v1/categories` et `GET /api/v1/topics` répondent avec des données publiques valides. Action : rendre la liste avec le nom et la couleur de la catégorie de chaque sujet. Résultat : tous les sujets API valides sont accessibles avec des liens confirmés, et aucune carte fictive n’est ajoutée. Preuve : Vitest pour la traduction du repository et Playwright de la liste.
   - `LOT02-AC-03 — Liste publique vide` : condition : l’API répond avec une liste valide ne contenant aucun sujet. Action : consulter `/` sans chercher une fixture. Résultat : un état « aucun sujet pour le moment » explicite est affiché et aucun contenu fictif n’apparaît. Preuve : Vitest/Testing Library avec liste vide et Playwright configuré avec une réponse vide.
   - `LOT02-AC-04 — Erreur réseau de liste` : condition : `GET /api/v1/categories` ou `GET /api/v1/topics` échoue réseau ou retourne une indisponibilité gérée. Action : tenter l’appel, sans fallback silencieux. Résultat : une erreur réseau ou de service est affichée avec une nouvelle tentative possible selon l’implémentation, jamais une liste fictive. Preuve : Vitest avec rejet `fetch`, Playwright avec interruption réseau ou réponse configurée.
   - `LOT02-AC-05 — Résolution directe du slug` : condition : la route `/topics/[slug]` est ouverte directement pour un slug présent une fois dans la liste API. Action : l’adapter résout ce slug vers l’identifiant API exact puis appelle `GET /api/v1/topics/{topic_id}`. Résultat : le détail du sujet confirmé s’affiche et l’URL locale reste sur son slug. Preuve : Vitest du repository avec liste API puis détail API, et Playwright ouverture directe.
   - `LOT02-AC-06 — Résolution directe par identifiant` : condition : le contrat réel confirme que le paramètre peut être un `topic_id` alors que aucun slug public n’est disponible. Action : l’adapter accepte uniquement une correspondance d’identifiant exacte ; sinon il rend une 404. Résultat : l’ouverture directe trouve le sujet lorsqu’il correspond exactement, sans construire ni deviner un slug synthétique. Preuve : Vitest avec identifiant connu/inconnu et Playwright ouverture directe.
   - `LOT02-AC-07 — 404 de sujet` : condition : aucun slug ni identifiant confirmé ne correspond au paramètre local. Action : traiter la ressource comme introuvable après les appels documentés. Résultat : une page « Sujet introuvable » avec « Revenir aux sujets » vers `/` apparaît ; aucune démonstration n’est présentée. Preuve : repository + Playwright sur un paramètre absent.
   - `LOT02-AC-08 — Chargement du détail` : condition : l’utilisateur ouvre un sujet confirmé pendant le chargement du détail et des commentaires. Action : effectuer séparément les lectures détail et commentaires après résolution. Résultat : un état de chargement du détail est visible, puis les données publiques ou leurs erreurs distinctes remplacent l’attente. Preuve : Vitest/Testing Library des états chargement/success/error et Playwright avec réponses retardées.
   - `LOT02-AC-09 — Détail API et commentaires` : condition : `GET /api/v1/topics/{topic_id}` et `GET /api/v1/topics/{topic_id}/comments` retournent des données publiques valides. Action : rendre catégorie, titre, auteur public, contenu et commentaires liés au même sujet. Résultat : le détail correspond à l’identifiant confirmé et aucun auteur privé ni donnée étrangère n’est affiché. Preuve : Vitest du repository/mapping et Playwright liste → détail.
   - `LOT02-AC-10 — Commentaires vides` : condition : l’API confirme une liste de commentaires vide. Action : rendre uniquement l’état liste vide des commentaires. Résultat : le texte « Aucun commentaire pour le moment » est visible, sans contrôle actif ni commentaire fictif. Preuve : Vitest/Testing Library et Playwright sur le détail.
   - `LOT02-AC-11 — Erreurs HTTP configurables` : condition : les appels concernés renvoient `429`, `500`, `502` ou `503`, ou une `422` correspondant à un paramètre invalide selon le contrat réel. Action : transmettre une erreur normalisée au rendu approprié. Résultat : chaque cas produit son état distinct lorsque le contrat le couvre : attente pour 429, paramètre invalide pour 422, indisponibilité explicite pour 500/502/503. Une réponse 401/403 n’est pas inventée comme cas public central. Preuve : tableau Vitest de simulations HTTP et Playwright pour au moins 429, 500/502/503 selon l’environnement simulé.
   - `LOT02-AC-12 — Navigation responsive` : condition : les états de liste, détail, chargement et erreur sont utilisés à 375 px, avec navigation clavier. Action : parcourir la page, le lien d’évitement, les liens sujets et le retour depuis une 404. Résultat : aucun défilement horizontal ni action masquée ; le focus reste visible et l’URL/les ancres restent cohérentes. Preuve : Playwright 375 px avec clavier, focus et calcul des largeurs.

5. **Limites et inconnues**
   - Limites : la forme exacte des réponses, les champs `slug` et `id`, la pagination éventuelle des sujets/commentaires et les durées des timeouts ne sont pas définies dans cette spec. Elles doivent être confirmées par le contrat réel avant implémentation.
   - Hypothèses réversibles : `ESTM_BLOG_API_URL` pointe vers l’environnement public approprié ; les listes publiques retournent des objets assez complets pour construire les catégories et les sujets ; l’API fournit soit un `slug`, soit un `topic_id`, soit les deux ; les commentaires sont une lecture seule dans ce lot.
   - Aucun arbitrage bloquant n’empêche la rédaction : toute préférence non confirmée reste une hypothèse. Si le contrat confirme une autre clé ou une pagination obligatoire, adapter la résolution sans élargir le périmètre.
   - Retour arrière : conserver le repository fictif et les fixtures dans le dépôt comme implantation de test. La correction peut remplacer l’implémentation de repository de production par le repository fictif uniquement dans les tests, puis restaurer l’implémentation API sans migration ni modification des données. Aucun fallback de production à une fixture n’est autorisé.
   - Risque principal : simuler un `slug` local à partir d’un titre et produire un lien faux. Ce risque est exclu par des correspondances exactes entre le paramètre et les champs API documentés.
   - Validation humaine : l’utilisateur valide la spec avant toute modification produit ; les valeurs réelles de l’environnement et les éventuels secrets ne sont pas ajoutés à cette spec.

6. **Validation**
   - Responsable prévu : le valideur humain désigné par le dépôt décide du statut final et confirme que le contrat réel couvre les routes, les champs de résolution et les erreurs concernées.
   - Date : à renseigner lors de la validation humaine.
   - Périmètre : uniquement le raccordement serveur des quatre routes publiques GET, les états associés, les tests ciblés et les règles de sécurité ci-dessus.
   - Aucun verdict ou changement produit n’est autorisé tant que cette spec reste « brouillon — à valider » ou si elle entre en contradiction avec le PRD.

7. **Vérification indépendante**
   - `LOT02-AC-01` : prévu — tests Vitest/Testing Library et Playwright du chargement ; validation humaine — observer le chargement réel après implémentation, aucun verdict prématuré.
   - `LOT02-AC-02` : prévu — Vitest du mapping puis Playwright de la liste ; validation humaine — confirmer noms/couleurs et absence de cartes fictives.
   - `LOT02-AC-03` : prévu — test vide Vitest/Playwright ; validation humaine — confirmer l’absence de fallback silencieux.
   - `LOT02-AC-04` : prévu — rejets réseau et réponse HTTP simulés ; validation humaine — confirmer que l’erreur reste visible et qu’aucun sujet fictif n’apparaît.
   - `LOT02-AC-05` : prévu — Vitest + Playwright en ouverture directe ; validation humaine — comparer l’URL, le sujet confirmé et l’identifiant API réel.
   - `LOT02-AC-06` : prévu — Vitest connu/inconnu + Playwright ; validation humaine — confirmer qu’aucun slug n’est inventé et qu’une inconnue devient 404.
   - `LOT02-AC-07` : prévu — repository + Playwright avec sujet absent ; validation humaine — vérifier le retour à la liste et l’absence de fallback.
   - `LOT02-AC-08` : prévu — Vitest/Playwright avec réponses retardées ; validation humaine — confirmer des états chargement puis succès/erreur clairement séparés.
   - `LOT02-AC-09` : prévu — Vitest mapping + Playwright détail/commentaires ; validation humaine — vérifier que les auteurs affichés sont publics et que les données appartiennent au sujet.
   - `LOT02-AC-10` : prévu — Vitest/Testing Library + Playwright ; validation humaine — confirmer l’absence de commentaire fictif ou de formulaire actif.
   - `LOT02-AC-11` : prévu — tableau Vitest des HTTP concernés et scénarios Playwright ciblés ; validation humaine — confirmer les distinctions 429/422/500/502/503 et l’absence de tests 401/403 non justifiés.
   - `LOT02-AC-12` : prévu — Playwright 375 px, clavier, focus, largeur ; validation humaine — rejouer les parcours sans défilement horizontal ni action masquée.
   - Limite de cette vérification indépendante : aucun verdict n’est enregistré dans cette spec ; chaque preuve doit être observée après implémentation. Une absence de preuve est une limite de validation, pas un défaut présumé.
