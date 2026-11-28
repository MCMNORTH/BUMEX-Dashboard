# Les avoirs

Une facture validée ou comptabilisée ne se modifie plus. Pour l'annuler, on émet un **avoir** : il reprend toutes ses lignes en sens inverse et est comptabilisé aussitôt.

**Qui :** un rôle qui comptabilise (administrateur, associé, responsable administratif et financier, manager, comptable).

## Émettre un avoir

1. Dans **Clients › Factures**, cliquez **Avoir** sur la ligne de la facture. Le bouton n'apparaît que sur une facture comptabilisée qui a encore un reste dû.
2. Renseignez le **Motif de l'avoir** et, si besoin, le **N° de l'avoir** (vide : automatique, `AV2611-0001`).

   ![La fenêtre de l'avoir](shot:sales-credit-dialog)
3. Cliquez **Émettre l'avoir**.

L'avoir est daté du jour. Le reste dû de la facture baisse d'autant ; sans encaissement, sa colonne Paiement indique **Soldée par avoir**.

![Une facture soldée par avoir](shot:sales-credit-settled)

## Ce qui est passé dans les livres

Le miroir de la facture, dans le journal des ventes, au taux de la facture : le produit et la TVA au débit, le compte du client au crédit pour le net, et la retenue à la source annulée.

> [!warn] Attention
> - L'avoir reprend **toute** la facture : pour une remise partielle, émettez l'avoir puis une nouvelle facture au bon montant.
> - Sur une facture déjà payée en partie, vérifiez le reste dû avant d'émettre l'avoir : Vanguard ne l'arrête pas si l'avoir dépasse ce qui reste.
> - Les avoirs n'ont pas de liste à eux : ils se retrouvent dans le journal des ventes (Comptabilité › Journaux).

## Voir aussi

- [Brouillon, validation, comptabilisation](doc:sales/lifecycle)
