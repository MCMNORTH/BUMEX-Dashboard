# Enregistrer une immobilisation

Un bien durable (matériel, véhicule, mobilier…) s'enregistre dans **Immobilisations › Nouvelle immobilisation**, avec son plan d'amortissement. Son achat peut être comptabilisé en même temps.

**Qui :** administrateur, associé, responsable administratif et financier, comptable ou manager, avec le module Immobilisations.

![Une immobilisation : le bien (1), l'écriture d'acquisition (2), l'aperçu du plan (3), l'enregistrement (4)](shot:assets-new)

## Enregistrer

1. Ouvrez **Immobilisations › Nouvelle immobilisation**.
2. Le bien **(1)** :
   - **Désignation** et **N° de série ou référence unique**.
   - **Catégorie** : elle donne la durée, la méthode et les comptes.
   - **Date d'acquisition** et **Mise en service** (le début de l'amortissement ; vide, la date d'acquisition).
   - **Valeur d'acquisition (HT)** et **Valeur résiduelle**.
   - **Durée (mois)** et **Méthode** : vides, celles de la catégorie.
   - **Localisation**, **Fournisseur**, **Notes**.
3. **Écriture d'acquisition (2)** :
   - *Aucune (déjà comptabilisée)* : l'achat est déjà dans les livres (par une facture fournisseur, par exemple) ;
   - *Immobilisation D · fournisseur C* : l'achat à crédit, sur le compte du fournisseur ;
   - *Immobilisation D · banque C* : l'achat payé, sur le compte bancaire choisi.

   Avec une écriture, indiquez la **TVA déductible**.
4. Vérifiez l'**aperçu du plan d'amortissement (3)** : la dotation et la valeur nette comptable de chaque année.
5. Cliquez **Enregistrer l'immobilisation (4)**. La fiche du bien s'ouvre.

Le code est donné automatiquement : `IMM-2026-001`, une série par année d'acquisition.

## Ce qui est passé dans les livres

Avec une écriture d'acquisition, dans le journal des immobilisations (IM), à la date d'acquisition : le compte d'immobilisation et la TVA déductible au débit, le fournisseur ou la banque au crédit.

> [!warn] Attention
> - *Immobilisation D · fournisseur C* ne crée pas de facture fournisseur : si l'achat est aussi saisi dans Fournisseurs, il serait compté deux fois. Choisissez alors *Aucune*.
> - Si l'écriture ne peut pas être passée (période verrouillée…), le bien n'est pas enregistré non plus.

## Voir aussi

- [Les catégories d'immobilisations](doc:assets/categories)
- [Le registre et la fiche d'un bien](doc:assets/sheet)
