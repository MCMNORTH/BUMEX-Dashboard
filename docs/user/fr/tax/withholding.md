# Les retenues et la déclaration

L'onglet **WHT et retenues** liste, sur une période, les retenues à la source dans les deux sens : celle que nos clients font sur nos factures (7 %), et celles que nous faisons sur nos fournisseurs (3 %, 15 %) et devons reverser au Trésor.

**Qui :** le module Fiscalité.

![Les retenues de la période et la carte Déclaration](shot:tax-withholding)

## Lire les retenues

1. Ouvrez **Fiscalité › WHT et retenues** et choisissez la période (**Du / Au**).
2. **WHT subie** : les factures clients comptabilisées qui portent la retenue de 7 % — base HT, taux, montant et statut.
3. **Retenues dues** : les factures fournisseurs comptabilisées qui portent une retenue — base, taux, montant et statut.
4. La carte **Déclaration** donne ce qui est **à reverser au Trésor** sur la période et le solde du compte des retenues (433), et la **WHT subie à imputer** et le solde de son compte (4421).
5. **Exporter (Excel)** télécharge les deux listes, pour préparer la déclaration.

## Reverser au Trésor

Le reversement se passe en Trésorerie : sur la ligne de relevé du paiement, **Affecter…** au compte des retenues (433) ; son solde redescend à zéro ([Affecter une ligne à des comptes](doc:bank/assign)).

> [!note]
> - Le statut *réglée* veut dire que la facture du client ou du fournisseur est payée, pas que la retenue a été reversée.
> - Vanguard ne dépose pas la déclaration : il prépare les montants.

## Voir aussi

- [La synthèse TVA et WHT](doc:tax/summary)
- [Saisir une facture fournisseur](doc:suppliers/new)
