# Les écarts de règlement

Quand un client paie un peu moins ou un peu plus que ce qu'il doit, l'écart reste ouvert jusqu'à ce que l'administrateur décide : le passer en perte (ou en produit), ou le laisser ouvert. Jusqu'à un seuil (500 MRU par défaut), Vanguard propose la décision ; au-delà, elle se fait à part, avec un motif.

**Qui :** l'administrateur décide. Les associés et le responsable administratif et financier règlent le seuil et les comptes.

## Décider un écart

Les écarts à décider s'affichent en haut de **Clients › Encaissements**, dans la carte **Écarts de règlement** :

![Les écarts à décider](shot:receipts-differences)

- **Facture … · reste dû** : le client a payé un peu moins. **En perte** passe le reste en charge, sur le compte affiché sur le bouton (chez BUMEX SA, 638001 *Charges diverses*), et solde la facture ; **Laisser ouverte** ne passe rien.
- **Encaissement … · trop-perçu** : le client a payé un peu plus. **En produit** passe le surplus en produit, sur le compte affiché (chez BUMEX SA, 748000 *Autres produits exceptionnels*) ; **Laisser à lettrer** le garde pour une prochaine facture.

Une décision *laisser ouvert* sort la ligne de la carte jusqu'au prochain encaissement sur cette facture.

## Au-delà du seuil

1. Cliquez **Solder un écart au-delà du seuil…** : les factures lettrées en partie dont le reste dépasse le seuil s'affichent.
2. Cliquez **Solder avec écart…** sur la facture.
3. Choisissez le **Compte** : *Frais bancaires*, *Écarts de règlement* ou *Perte de change*.
4. Écrivez le **Motif (obligatoire)**, par exemple *frais retenus par la banque du client*.

   ![Solder un écart au-delà du seuil](shot:receipts-beyond)
5. Cliquez **Solder**.

## Le seuil et les comptes

Le seuil se règle par entité dans **Comptabilité › Journaux · tiers**, carte **Règles de gestion** : **Seuil des écarts de règlement** (de 0 à 100 000, dans la devise de l'entité).

![Le seuil des écarts de règlement](shot:receipts-tolerance)

Les comptes utilisés se règlent dans la carte **Comptes de paramétrage** du même onglet : *Écarts de règlement (perte)* et *Écarts de règlement (produit)*.

## Ce qui est passé dans les livres

Dans le journal des opérations diverses, à la date du jour, sans mouvement de banque :

| Décision | Débit | Crédit |
|---|---|---|
| En perte (reste dû) | écarts de règlement (perte) | compte du client |
| En produit (trop-perçu) | compte du client | écarts de règlement (produit) |
| Au-delà du seuil | le compte choisi | compte du client |

> [!tip] Bon à savoir
> Un écart en devise est comparé au seuil après conversion dans la devise de l'entité ; la carte affiche les deux montants.

## Voir aussi

- [Enregistrer un encaissement](doc:receipts/record)
- [Lettrer plus tard, délettrer](doc:receipts/lettering)
