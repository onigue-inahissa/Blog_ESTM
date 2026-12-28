---
Statut: validé — lot demandé par le brief LOT-05 R08
Date: 2026-12-27
---

# Spec technique — LOT-05 inscription R08

1. **Exigences produit** : PRD R08/R05/R03. Depuis le site, un visiteur initie une inscription en deux étapes, reçoit une confirmation neutre pour toute réponse 202, puis confirme avec le code sans créer de session. Une création n’est annoncée que pour un 201 portant `role: "member"`. Aucun compte réel ni donnée fictive réelle n’est utilisé.

2. **Périmètre** : inclus route `/signup`, formulaire client en deux étapes, proxies `/api/auth/signup` et `/api/auth/signup/confirm`, repository auth, navigation compte et bannière de succès connexion. Réutilisation du repository auth, des cookies de session, des liens de compte et des conventions CSRF existantes. Exclus publication, modération, média, administration centrale, mise en ligne, clés personnelles et changement du contrat central.

3. **Décisions techniques** :
   - Solution directe : étendre `auth-repository` et utiliser une molécule React locale avec état discriminant `step/status`.
   - Alternative écartée : réunir les deux étapes dans une page serveur ou appeler l’API centrale depuis le navigateur ; écartées pour préserver les secrets/URL serveur et la neutralité de la réponse.
   - Aucun patron logiciel supplémentaire : les proxies Next.js suivent les routes auth existantes.
   - Contrat live OpenAPI 0.5.1 vérifié : signup accepte `{email}`, retourne 202/422/429/502/503 ; confirm accepte `{email,code,display_name,password}`, retourne 201/400/422/429/503.
   - Aucune donnée de rôle n’est envoyée. Aucun cookie de session n’est créé par confirmation.

4. **Critères d’acceptation** :
   - C1 : email frontend valide puis POST neutre 202 ; la vue ne distingue pas adresse disponible/inexistante.
   - C2 : confirmation exige code non vide, nom non vide, mot de passe >=12 caractères, différent du nom affiché et de l’email insensible à la casse.
   - C3 : 201 avec `role: member` seulement redirige `/login?signup=success`; aucun autre 201 ne confirme la création.
   - C4 : 400 code invalide/expiré/consommé ; 422 associe les erreurs aux champs ; 429 délai ; 502/503 indisponibilité distincte ; réseau distinct.
   - C5 : double soumission bloquée ; saisies utiles conservées ; mots de passe retirés après 400/422/429/503 si possible.
   - C6 : mutations same-origin avec `X-ESTM-CSRF: 1`; aucune variable `NEXT_PUBLIC_`, secret ou clé technique.
   - C7 : Vitest repository/routes/form, Playwright 375px + clavier, simulations e2e sans API réelle ni compte fictif réel.

5. **Limites** : l’environnement live peut ne pas exposer l’inscription malgré OpenAPI ; toute route absente doit rester neutre/indisponible sans simulation. Les décisions visuelles restent cohérentes avec les tokens et contrôles existants.

6. **Validation** : Haby implémente à partir de ce lot explicite ; Bineta vérifie indépendamment les critères et les preuves.

7. **Vérification indépendante** : à compléter après exécution par Bineta.
