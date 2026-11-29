# Les catégories d'immobilisations

Chaque immobilisation appartient à une **catégorie** : elle en reprend la durée, la méthode d'amortissement et les comptes. On règle les catégories une fois, dans **Immobilisations › Catégories**.

**Qui :** administrateur, associé, responsable administratif et financier, comptable ou manager, avec le module Immobilisations.

![Les catégories (1), une catégorie non amortissable (2), Créer (3)](shot:assets-categories)

## La liste (1)

Chaque catégorie donne son code, son nom, sa **durée** et son **taux**, sa **méthode** (*Linéaire* ou *Dégressif*), son **compte d'immobilisation**, son **compte d'amortissement** et le nombre de biens. **Modifier** ouvre la catégorie dans le formulaire.

## Créer une catégorie

1. **Code (clé de paramétrage)** : 2 à 16 lettres, chiffres ou `_` (`IT`, `VEHICLE`…). Il ne change plus ensuite.
2. **Nom**.
3. **Non amortissable (terrains) (2)** : à cocher pour un terrain — aucune dotation, le bien reste au bilan à son coût.
4. Sinon, **Durée par défaut (mois)** (6 à 600) et **Méthode**.
5. **Compte d'immobilisation** (classe 2) et **Compte d'amortissements** (28…).
6. **Créer (3)**.

La dotation est passée sur le compte de dotations du paramétrage (680 dans le plan mauritanien) ; une catégorie peut avoir le sien avec la clé `DEPR_EXPENSE:<code>`.

> [!tip] Bon à savoir
> - Changer la durée ou la méthode d'une catégorie ne change pas les biens déjà enregistrés : chacun garde les siennes.
> - Une catégorie ne se supprime pas, et ne passe plus en *non amortissable* dès qu'un de ses biens a été amorti.
> - Le plan mauritanien n'a pas de compte de terrains : créez-le dans le [plan comptable](doc:accounting/chart) avant la catégorie.

## Voir aussi

- [Enregistrer une immobilisation](doc:assets/new)
- [Les dotations de l'exercice](doc:assets/depreciation)
