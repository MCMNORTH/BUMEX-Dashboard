# Compte d'attente et reclassement

Une ligne qu'on ne sait pas encore expliquer peut être **mise en attente** : elle est passée sur le compte d'attente (488), la banque est à jour, et on la **reclasse** plus tard sur le bon compte.

**Qui :** un rôle qui comptabilise, avec le module Trésorerie.

## Mettre en attente

Dans **Trésorerie › Rapprochement**, cliquez **Mettre en attente** sur la ligne. Elle est passée tout de suite, à sa date : la banque d'un côté, le compte d'attente de l'autre.

## Reclasser

1. Cliquez la vue **En attente (488…)**. Un bandeau compare le solde du compte d'attente aux lignes en attente de tous les comptes ; il passe en orange s'ils ne concordent pas.
2. Cliquez **Reclasser…** sur la ligne.
3. Choisissez le ou les comptes (et un tiers si besoin), comme pour [affecter une ligne](doc:bank/assign), et la **Date du reclassement**.

   ![Une ligne en attente, reclassée](shot:bank-suspense)
4. Cliquez **Reclasser**.

Le reclassement passe une écriture d'opérations diverses du compte d'attente vers le compte choisi ; le compte bancaire ne bouge pas.

> [!tip] Bon à savoir
> - Une ligne en attente ne lettre pas une facture : pour encaisser une facture, dérapprochez-la d'abord ([Dérapprocher, supprimer une ligne](doc:bank/undo)), puis affectez-la en *Factures client*.
> - Une ligne reclassée à la main par une écriture du même montant sort de la liste ; un reclassement groupé de plusieurs lignes n'est pas reconnu.
> - Les lignes en attente figurent aussi dans la vue *Rapprochées*.

## Voir aussi

- [Rapprocher le relevé](doc:bank/reconcile)
