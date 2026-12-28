# Spec technique — LOT-06 R09 Médias

Statut : validé pour implémentation.

1. **Exigences produit** : PRD R09. Le membre doit comprendre les limites médias sans pouvoir téléverser ou publier de média, tandis que le texte du sujet reste disponible.
2. **Périmètre** :
   - inclus : types et repository serveur de la policy, proxy Next GET `/api/media/policy`, section « Médias » accessible dans le formulaire sujet, états loading/error/not implemented, helpers futurs de validation HTTP/réseau, tests unitaires et E2E.
   - exclus : upload réel, route ou soumission upload, modification backend/migration, secret média, clé API, publication avec média.
   - aucune donnée réelle ni nommage d’endpoint upload n’est ajouté.
3. **Décisions techniques** :
   - solution directe : repository serveur dédié, consommé uniquement par la route Next publique.
   - route GET `/api/media/policy` : proxy sans cookie ni secret; proxy serveur vers `ESTM_BLOG_API_URL/api/v1/media/policy`.
   - composant client minimal pour le chargement navigateur de la section; aucun champ fichier ni action de téléversement.
   - helpers purs pour les codes 413/415/422/429/réseau, testables sans succès ni appel upload.
   - alternative rejetée : exposer directement l’API backend au navigateur ou inventer un endpoint upload.
4. **Critères d’acceptation** :
   - C1 : `GET /api/media/policy` retourne la policy normalisée ou un état d’erreur contrôlé sans fuite backend.
   - C2 : le repository lit l’audit live : formats image/vidéo, tailles, pixels, durées et états.
   - C3 : la section affiche « Téléversement pas encore disponible », puis les formats et limites dynamiques lors de `not_implemented`.
   - C4 : aucun fichier réellement sélectionné ni champ input téléversable n’est rendu.
   - C5 : loading, erreur réseau/API et not implemented sont distincts; aucune branche ne montre un succès.
   - C6 : les helpers 413/415/422/429/réseau ont des tests unitaires et ne déclenchent aucune soumission.
   - C7 : Playwright vérifie 375 px et desktop, absence de dépassement horizontal et texte.
5. **Limites** : OpenAPI ne fournit aucun endpoint upload. La feature reste informative jusqu’au raccordement backend.
6. **Validation** : lot accepté par la demande explicite de LOT-06 R09 dans le présent échange.
7. **Vérification indépendante** : Haby fournit les preuves locales; Bineta vérifie indépendamment les critères.
