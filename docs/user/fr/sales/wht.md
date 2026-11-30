# La retenue à la source subie

Certains clients retiennent 7 % sur nos factures et les reversent au Trésor. Cette retenue est une créance sur le Trésor : Vanguard la passe à la comptabilisation de la facture et la liste dans l'onglet **WHT subie**.

**Qui :** le module Clients.

## Appliquer la retenue

Sur la facture, choisissez **7 %** dans la colonne **WHT** des lignes concernées (la fiche du client peut la proposer par défaut). Le client paie le **Net à payer** : le TTC moins la retenue. Voir [Créer une facture](doc:sales/new).

## Suivre les retenues

![Les retenues subies sur la période](shot:sales-wht)

1. Ouvrez **Clients › WHT subie**.
2. Choisissez la **Période** (*Du*, *Au*) : par défaut, du 1er janvier à aujourd'hui.
3. Chaque facture comptabilisée qui porte une retenue est listée : date, facture, client, **devise de la facture**, **base HT** et **WHT** en monnaie de l'entité (le HT des lignes qui la portent, au taux de la facture), **taux** et **statut** (*Réglée* quand la facture est payée, *Ouverte* sinon).
4. **Exporter (Excel)** télécharge la liste et un récapitulatif par mois.

La carte de droite donne le total, le **compte de suivi** (la créance sur le Trésor) et, pour comparaison, les retenues dues sur nos achats.

> [!note]
> Les retenues que nous devons sur nos propres achats (3 %, 15 %) et leur reversement se suivent dans Fiscalité.

## Voir aussi

- [Créer une facture](doc:sales/new)
