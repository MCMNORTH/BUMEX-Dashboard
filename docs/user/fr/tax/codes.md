# Codes taxe et règles de TVA

Les **codes taxe** (TVA, retenues) donnent les taux et les comptes ; les **règles de TVA** choisissent le code de chaque ligne de facture client selon le régime du client et la catégorie de la prestation.

**Qui :** administrateur, associé, responsable administratif et financier, comptable ou manager, avec le module Fiscalité.

## Les codes taxe

![Les codes taxe de l'entité](shot:tax-codes)

**Fiscalité › Codes taxe** liste chaque code : libellé (et sa mention), nature (*TVA*, *WHT · clients*, *Retenue due · fournisseurs*), taux, statut du produit, comptes et utilisation. **Modifier** ouvre un code.

Pour en créer un :

1. **Code** (2 à 12 lettres, chiffres ou tirets) et **Nature** : *TVA* ou *WHT · retenue à la source*.
2. **Libellé** et **Taux (%)**.
3. Pour une TVA : **Statut du produit** (taux normal, réduit, exonéré, export…) et les comptes de **TVA collectée** et **déductible**.
4. Pour une retenue : le compte **à reverser** (retenue faite sur nos achats) ou le compte **subie** (retenue faite sur nos ventes).
5. **Créer**.

Le plan mauritanien installe TVA-16 (16 %), GTA-EXO, EXO, EXP-0 (0 %), RAS-3, RAS-15 (retenues dues) et RAS-7 (retenue subie). Un code ne se supprime pas, et son code et sa nature ne changent plus.

## Les règles de TVA

![La grille des règles de TVA](shot:tax-rules)

**Fiscalité › Règles TVA** est une grille : une ligne par **régime du client** (Standard, GTA, Exonéré, Non-résident, Organisme public) et le défaut de l'entité, une colonne par **catégorie** (Audit, Fiscal, Juridique, Conseil, IT, Autre) et *Toutes catégories*. Choisissez le code d'une case : il est enregistré aussitôt.

Pour une ligne de facture client, Vanguard prend, dans l'ordre :

1. le code forcé sur la ligne ;
2. la règle régime + catégorie ;
3. la règle du régime seul ;
4. la règle de la catégorie seule ;
5. le défaut de l'entité.

Pour vider une case, choisissez *— (hérite)* : la règle est retirée et la case reprend le niveau supérieur.

> [!note]
> Les règles ne valent que pour les factures clients ; la TVA d'une facture fournisseur se choisit à la saisie.

## Voir aussi

- [Les mentions des factures](doc:tax/notes)
- [Créer une facture](doc:sales/new)
