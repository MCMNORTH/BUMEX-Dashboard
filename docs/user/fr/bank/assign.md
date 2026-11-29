# Affecter une ligne à des comptes

Une ligne de relevé que rien n'explique s'**affecte** : à n'importe quel compte, avec un tiers (client, fournisseur, salarié) si besoin, et répartie sur plusieurs comptes. Elle peut aussi encaisser des factures client ou régler une facture fournisseur.

**Qui :** un rôle qui comptabilise, avec le module Trésorerie ; les modes factures demandent aussi le module Clients ou Fournisseurs.

## Affecter à un compte

1. Dans **Trésorerie › Rapprochement**, cliquez **Affecter…** sur la ligne. Le panneau s'ouvre sous elle.

   ![Une ligne affectée à un compte, avec un tiers (2) et une règle (3)](shot:bank-assign)
2. **Compte (1)** : tapez son numéro ou son nom (les comptes des banques sont exclus : un mouvement entre deux comptes est un [virement interne](doc:bank/transfers)).
3. **Tiers (2)** : *Sans tiers*, *Client*, *Fournisseur* ou *Salarié*, puis la personne. Choisir un client ou un fournisseur prend son compte auxiliaire ; un salarié, le compte des salaires à payer. Un compte qui exige un client ou un fournisseur l'impose.
4. Le **libellé** reprend celui du relevé ; changez-le si besoin.
5. **Créer une règle (3)** : cochez-la pour que les prochaines lignes au même libellé soient proposées sur ce compte ([Les règles de libellé](doc:bank/rules)). Le texte à reconnaître est prérempli sans les numéros ni les dates.
6. Cliquez **Comptabiliser**. Le bouton reste grisé tant que la répartition ne fait pas le montant de la ligne ; l'erreur s'affiche en orange.

## Répartir sur plusieurs comptes

1. Mettez le montant du premier compte, puis cliquez **+ répartir sur un autre compte** : une ligne s'ajoute avec ce qui reste.
2. Choisissez son compte, son tiers et son libellé. **×** retire une ligne.
3. *reste X à répartir* ou *X de trop* indique l'écart ; **Comptabiliser** quand il est à zéro.

![Un loyer réparti entre le loyer et l'assurance](shot:bank-assign-split)

## Encaisser des factures, régler un fournisseur

Les boutons en tête du panneau changent de mode :

- **Factures client** (une entrée) : choisissez le client, puis le montant à lettrer sur chacune de ses factures ouvertes (**Répartir** les remplit, de la plus ancienne à la plus récente). L'encaissement est créé, lettré, et la ligne rapprochée — comme dans [Enregistrer un encaissement](doc:receipts/record).
- **Facture fournisseur** (une sortie) : choisissez la facture à régler. Toute la ligne la règle ; elle ne peut pas dépasser ce qui reste dû.

  ![Le règlement d'une facture fournisseur depuis sa ligne](shot:bank-assign-supplier)
- **Virement interne** : voir [Les virements internes](doc:bank/transfers).

## Ce qui est passé dans les livres

Dans le journal du compte (banque ou caisse), à la date de la ligne : une sortie débite chaque compte de la répartition et crédite la banque ; une entrée fait l'inverse. Une affectation à un compte de tiers ne lettre aucune facture : pour solder une facture, utilisez le mode *Factures client* ou *Facture fournisseur*.

## Voir aussi

- [Rapprocher le relevé](doc:bank/reconcile)
- [Compte d'attente et reclassement](doc:bank/suspense)
