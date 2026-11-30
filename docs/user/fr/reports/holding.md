# La holding : consolidé et intercompany

La page **Holding · consolidé**, sur l'étage de la holding, additionne les étages du groupe en MRU, élimine les factures entre entités du groupe et signale l'état de chacun.

**Qui :** les associés, le responsable administratif et financier et l'administrateur qui ont la consolidation du groupe.

![Le tableau consolidé : les chiffres (1) et les étages (2)](shot:reports-holding)

## Le tableau de bord

1. Ouvrez-la depuis le menu des étages (**BUMEX Holding**) ou la carte **Tableau consolidé** des Rapports.
2. **Les chiffres (1)** : chiffre d'affaires consolidé (après élimination des intercos), résultat cumulé des étages, trésorerie du groupe et créances en retard, en MRU.
3. **Les étages (2)** : pour chacun, sa devise, son plan, son CA, son résultat, sa trésorerie et ses créances en retard (en MRU), ses missions en retard (sur ses missions en cours), ses brouillons, ses voyants par module et son signal (*Dans les seuils*, *Attention*, *Action requise*). **Entrer** ouvre l'étage.
4. En pied : la somme des étages, les éliminations intercos, le consolidé.

Les montants en MAD (BUMEX Maroc) sont convertis au dernier taux connu de la table des taux, indiqué sous le tableau. Sans taux, l'étage reste à part, *Non converti*, hors des totaux : saisissez le taux dans [les taux de change](doc:accounting/rates). Un étage que vous ne voyez pas est marqué *Non autorisé* et exclu des totaux.

## Les intercos

![Les factures intercompany](shot:reports-ic)

**Intercos** liste les factures de vente comptabilisées dont le client est une entité du groupe (marquée *groupe* dans [les fiches clients](doc:sales/customers)) : document, de, vers, date, HT, TTC, statut et l'élimination. Seul le chiffre d'affaires est éliminé ; la charge se saisit chez l'entité destinataire comme toute [facture fournisseur](doc:suppliers/new).

## Voir aussi

- [Les cartes de pilotage](doc:reports/cards)
- [Les taux de change](doc:accounting/rates)
