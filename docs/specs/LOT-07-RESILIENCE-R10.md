---
Statut : valide pour le lot LOT-07 R10.
---

# Spec technique — LOT-07 Résilience R10

## Exigences produit

- Références : [PRD R10](../PRD.md), R05 et R01.
- Un contenu publié reste accessible depuis la récupération réelle. Une panne est annoncée sans publication factice ni perte du sujet déjà résolu.

## Périmètre

- Inclus : pages App Router, chargements, not-found, erreurs globales et sujet, séparation de la récupération des commentaires, repository HTTP, contrôle de configuration et tests.
- Exclus : changement d’architecture, ajout de données de démonstration comme fallback, modification de l’API centrale, secret ou clé ajoutée au dépôt.
- Fichiers principaux : `src/app/error.tsx`, `src/app/loading.tsx`, `src/app/page.tsx`, `src/app/not-found.tsx`, `src/app/topics/[slug]/*`, `src/features/topics/topic-repository.ts`, `scripts/check-agent-config.mjs`, tests unitaires et E2E associés.

## Décisions techniques

- Solution directe : conserver les Server Components. La page d’accueil laisse remonter `TopicRepositoryError`; `src/app/error.tsx` affiche une erreur avec `reset`.
- Aucun fallback fictif. La liste reste vide seulement pour une réponse vide réelle.
- La page sujet charge d’abord le sujet, puis les commentaires dans une seconde tentative isolée. Si les commentaires échouent, l’article reste rendu et une alerte texte affiche « Commentaires indisponibles ».
- Chargements : squelettes CSS ou régions textuelles avec `role="status"`; pas de faux succès.
- Patron : aucun patron supplémentaire. Le repository demeure l’adaptateur HTTP existant; la frontière déjà présente pour les erreurs HTTP est conservée.

## Critères d’acceptation

- **R10-A01** : 404, 429, 500, 502, 503, réseau et expiration sont normalisés par le repository, sans données fictives.
- **R10-A02** : l’accueil affiche une erreur réelle, pas une liste simulée; une action Réessayer appelle `reset`.
- **R10-A03** : le chargement global et sujet expose un état accessible `role="status"` et un squelette lisible.
- **R10-A04** : une erreur de commentaires affiche exactement une alerte « Commentaires indisponibles »; le titre et le corps du sujet restent présents.
- **R10-A05** : not-found reste un état distinct avec retour vers la liste.
- **R10-A06** : aucun débordement horizontal à 320 puis 375 px pour les parcours chargés.
- **R10-A07** : aucun secret réel ni valeur réelle de mot de passe n’est ajouté. Les propriétés `password`, `body.password` et `token` ne produisent pas de faux positifs dans le check de configuration.
- **R10-A08** : les contrôles repository, page, E2E, configuration, architecture, lint, typage et build passent.

## Limites et inconnues

- L’indisponibilité des commentaires ne peut être simulée en E2E sans route de test dédiée; elle est vérifiée au niveau de la page Vitest.
- L’état HTTP réel dépend de l’API configurée. Sans `ESTM_BLOG_API_URL`, l’application affiche une erreur au lieu d’un fallback.
- Recul : retirer les fichiers d’erreur ou restaurer les versions précédentes du repository.

## Validation

- Validé par l’utilisateur via le brief « implémentation complète » du lot LOT-07 R10.

## Vérification indépendante

- Haby rapporte les preuves locales; Bineta vérifie séparément chaque critère sans modification silencieuse.
