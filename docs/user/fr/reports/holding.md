# La holding : consolidé et intercompany

La page **Holding · consolidé**, dans l'entité holding (BUMEX Holding), additionne les entités du groupe en MRU, élimine les factures entre entités du groupe et signale l'état de chacune.

**Qui :** les associés, le responsable administratif et financier et l'administrateur qui ont la consolidation du groupe.

![Le tableau consolidé : les chiffres (1) et les entités (2)](shot:reports-holding)

## Le tableau de bord

1. Ouvrez-la depuis le menu **Entités du groupe** (**BUMEX Holding**) ou la carte **Tableau consolidé** des Rapports.
2. **Les chiffres (1)** : chiffre d'affaires consolidé (après élimination des intercos), **Résultat cumulé des entités**, trésorerie du groupe et créances en retard, en MRU.
3. **Les entités (2)** : pour chacune, sa devise, son plan, son CA, son résultat, sa trésorerie et ses créances en retard (en MRU), ses missions en retard (sur ses missions en cours), ses brouillons, ses voyants par module et son signal (*Dans les seuils*, *Attention*, *Action requise*). **Ouvrir** passe dans cette entité.
4. En pied : la **Somme des entités**, les éliminations intercos, le consolidé.

Les montants en MAD (BUMEX Maroc) sont convertis au dernier taux connu de la table des taux, indiqué sous le tableau. Sans taux, l'entité reste à part, *Non converti*, hors des totaux : saisissez le taux dans [les taux de change](doc:accounting/rates). Une entité que vous ne voyez pas est marquée *Non autorisé* et exclue des totaux.

## Les intercos

![Les factures intercompany](shot:reports-ic)

**Intercos** liste les factures de vente comptabilisées dont le client est une entité du groupe (marquée *groupe* dans [les fiches clients](doc:sales/customers)) : document, de, vers, date, HT, TTC, statut et l'élimination. Seul le chiffre d'affaires est éliminé ; la charge se saisit chez l'entité destinataire comme toute [facture fournisseur](doc:suppliers/new).

## Voir aussi

- [Les cartes de pilotage](doc:reports/cards)
- [Les taux de change](doc:accounting/rates)
