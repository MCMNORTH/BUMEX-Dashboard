# Régler les fournisseurs

Une facture comptabilisée se règle de deux façons : depuis sa **ligne de relevé** en Trésorerie (la meilleure), ou dans **Fournisseurs › Règlements**. L'onglet **À payer** montre ce qui reste dû.

**Qui :** un rôle qui comptabilise, avec le module Fournisseurs.

## Depuis la ligne de relevé (recommandé)

Dans **Trésorerie › Rapprochement**, sur la ligne de sortie : **Affecter…** › **Facture fournisseur**, choisissez la facture, puis **Comptabiliser**. Le règlement est passé et la ligne rapprochée en une fois ([Affecter une ligne à des comptes](doc:bank/assign)).

## Depuis Règlements

![Le règlement d'une facture](shot:sup-payments)

1. Ouvrez **Fournisseurs › Règlements** (ou **Régler** sur la ligne de la facture).
2. **Facture comptabilisée** : la facture à régler (les plus proches de l'échéance d'abord).
3. **Montant** (le reste dû par défaut), **Date**, **Compte bancaire** (même devise), **Référence du virement**.
4. Si la ligne de sortie est déjà importée, la case **Rapprocher avec la ligne du relevé du …** (cochée) la relie au règlement.
5. **Enregistrer le règlement**.

Un règlement partiel laisse la facture *Comptabilisée* pour le solde.

Écriture : le compte du fournisseur au débit, la banque au crédit, au taux du jour du règlement.

> [!tip] Bon à savoir
> Un règlement saisi ici avant l'import de sa ligne est proposé dans le rapprochement (**Règlement RF… · fournisseur**, **Rapprocher**) ; affecter cette ligne au fournisseur est refusé, pour ne pas passer le règlement deux fois.

## Ce qui reste à payer

![Les dettes fournisseurs](shot:sup-payables)

**Fournisseurs › À payer** liste chaque facture ouverte : son reste dû, sa contre-valeur et son retard ; un second tableau regroupe par fournisseur. La carte **État des dettes** les range par ancienneté (non échu, 1–30, 31–90, 90+ jours) ; **Exporter (Excel)** les télécharge.

## La retenue à la source

La retenue faite sur la facture reste due au Trésor : elle se reverse depuis la Trésorerie, en affectant la ligne de paiement au compte de la retenue (433) — voir [Les retenues et la déclaration](doc:tax/withholding).

## Voir aussi

- [Approuver ou rejeter une facture](doc:suppliers/approval)
- [Rapprocher le relevé](doc:bank/reconcile)
