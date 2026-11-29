# Les fiches fournisseurs

La fiche d'un fournisseur porte ce qui sert à saisir et régler ses factures : son code, son compte auxiliaire, sa retenue à la source par défaut, son délai de paiement et son compte de charge habituel.

**Qui :** le module Fournisseurs.

![Les fournisseurs (1) et le formulaire (2)](shot:sup-records)

## La liste (1)

Ouvrez **Fournisseurs › Fiches**. Chaque fournisseur donne son **code auxiliaire**, son nom (avec e-mail, téléphone et NIF), son **compte collectif**, son **régime**, sa **retenue**, son **délai**, son **compte de charge** et son **solde auxiliaire**. **Modifier** et **Supprimer** sur chaque ligne.

## Créer un fournisseur (2)

1. **Nom** (obligatoire).
2. **Code auxiliaire** : vide, il est donné automatiquement (`F001`, `F002`…).
3. **Compte collectif** : celui du paramétrage, ou un autre.
4. **Régime** : Standard, GTA · sous-traitant enregistré, Exonéré, Non-résident, Organisme public.
5. **Retenue à la source** : *Aucune*, *RAS-3 · 3 %* ou *RAS-15 · 15 %* — la retenue que nous faisons sur ses factures, proposée à chaque saisie.
6. **Délai (jours)** (30 si vide), **NIF**, **E-mail**, **Téléphone**, **Adresse**.
7. **Compte de charge par défaut** : proposé à chaque facture.
8. **Créer** : la fiche et son compte auxiliaire sont créés.

Changer le code ou le nom renomme le compte auxiliaire.

> [!note]
> Le régime de la fiche n'agit pas sur la TVA des factures fournisseurs : elle se choisit à la saisie. Un fournisseur qui a des factures ne se supprime pas.

## Voir aussi

- [Saisir une facture fournisseur](doc:suppliers/new)
- [Journaux et comptes des tiers](doc:accounting/setup)
