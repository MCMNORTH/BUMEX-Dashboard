# Les avoirs

Une facture validée ou comptabilisée ne se modifie plus. Pour la corriger, on émet un **avoir** : sur tout ou partie de ses lignes, d'un montant choisi, comptabilisé aussitôt.

**Qui :** un rôle qui comptabilise (administrateur, associé, responsable administratif et financier, manager, comptable).

## Émettre un avoir

1. Dans **Clients › Factures**, cliquez **Avoir** sur la ligne de la facture. Le bouton apparaît sur une facture comptabilisée, payée ou non, tant qu'il reste quelque chose à créditer.
2. La fenêtre rappelle le TTC, ce qui est déjà crédité et le reste dû, puis les lignes avec leur HT facturé, déjà crédité et restant.

   ![La fenêtre de l'avoir](shot:sales-credit-dialog)
3. Cochez les lignes à créditer et indiquez le **Montant HT à créditer** : il est réparti au prorata des lignes cochées, leur TVA et leur retenue suivant (au plus ce qui reste à créditer).
4. **Date de l'avoir** (aujourd'hui par défaut, pas avant la facture, dans une période ouverte), **Motif de l'avoir** (obligatoire) et, si besoin, **N° de l'avoir** (vide : automatique, `AV2611-0001`).
5. Vérifiez le récapitulatif (HT, TVA, TTC, WHT reprise, *Déduit de la créance*), puis **Émettre l'avoir**.

Le reste dû de la facture baisse d'autant ; entièrement créditée et sans encaissement, sa colonne Paiement indique **Soldée par avoir**.

![Une facture soldée par avoir](shot:sales-credit-settled)

## Un avoir plus grand que le reste dû

Sur une facture déjà payée en tout ou partie, l'avoir peut dépasser ce qu'elle doit encore : la fenêtre le signale. L'excédent revient au client : ses encaissements sur cette facture sont délettrés d'autant et apparaissent dans **Encaissements › Non lettrés**, à lettrer sur une autre facture, à rembourser ou à solder ([Lettrer plus tard, délettrer](doc:receipts/lettering)).

## La liste des avoirs

L'onglet **Avoirs** liste les avoirs de l'entité : numéro, date, facture, client, devise, HT, TVA, TTC et motif ; la recherche porte sur le numéro, la facture, le client et le motif.

![La liste des avoirs](shot:sales-credit-list)

## Ce qui est passé dans les livres

Le miroir des lignes créditées, dans le journal des ventes, au taux de la facture : le produit et la TVA au débit, le compte du client au crédit pour le net, et la retenue à la source reprise à proportion.

> [!tip] Bon à savoir
> Un avoir répartit un seul montant : pour des montants différents selon les lignes, émettez un avoir par ligne.

## Voir aussi

- [Brouillon, validation, comptabilisation](doc:sales/lifecycle)
- [Lettrer plus tard, délettrer](doc:receipts/lettering)
