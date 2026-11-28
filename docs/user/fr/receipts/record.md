# Enregistrer un encaissement

Un encaissement enregistre l'argent reçu d'un client sur un compte bancaire, et le **lettre** sur ses factures : il dit quelles factures il paie. Un même encaissement peut payer plusieurs factures, ou en partie seulement.

**Qui :** un rôle qui comptabilise (administrateur, associé, responsable administratif et financier, manager, comptable), avec le module Clients.

## Depuis la liste des factures

Le plus simple : dans **Clients › Factures**, cliquez **Encaisser** sur la ligne de la facture. L'encaissement s'ouvre déjà rempli : le client, la devise, le montant restant dû, la facture lettrée et sa référence.

![Le bouton Encaisser d'une facture ouverte](shot:receipts-from-invoice)

## Un encaissement sur plusieurs factures

1. Ouvrez **Clients › Encaissements**.
2. Dans la carte **Encaissement (1)**, choisissez le **Client** : sa devise et son compte bancaire favori sont repris. Renseignez le **Montant reçu**, la **Date**, le **Compte bancaire** (dans la même devise) et la **Référence** (le libellé du virement, par exemple).

   ![Un encaissement réparti sur les factures du client](shot:receipts-form)
3. **À lettrer (2)** liste les factures ouvertes du client dans cette devise, de la plus ancienne à la plus récente. Tapez le montant à lettrer sur chacune, ou cliquez **Répartir (les plus anciennes d'abord) (3)**.
4. Sous le tableau, Vanguard indique ce qui est lettré et ce qui reste : *reste X à lettrer plus tard*, ou en rouge si le lettrage dépasse l'encaissement.
5. Cliquez **Enregistrer l'encaissement (4)**.

Une facture entièrement couverte passe à **Payée** ; en partie, à **Partiellement payée**.

## La liste des encaissements

![Les encaissements et le filtre Non lettrés](shot:receipts-list)

Sous la carte, la liste montre les encaissements **Récents**, ou les **Non lettrés** : leur montant, ce qui est **Lettré**, le **Reste** et s'ils sont **Rapprochés** d'une ligne de relevé. Cliquez une ligne pour voir sur quelles factures elle est lettrée.

## Ce qui est passé dans les livres

| Écriture | Débit | Crédit |
|---|---|---|
| L'encaissement, dans le journal du compte bancaire | compte de la banque | compte du client |
| Si le taux a changé entre la facture et l'encaissement (devise) | gain : compte du client · perte : 678 | gain : 778 · perte : compte du client |

> [!tip] Bon à savoir
> - Le taux d'un encaissement en devise vient de la table des taux à sa date (**Paramètres › Taux de change**) : s'il manque, l'encaissement est refusé.
> - Un acompte sans facture s'enregistre sans rien lettrer : il reste **à lettrer** ([Lettrer plus tard, délettrer](doc:receipts/lettering)).
> - Une petite différence (quelques centaines d'ouguiyas) entre ce qui est dû et ce qui est reçu se traite dans les [écarts de règlement](doc:receipts/differences).

## Voir aussi

- [Lettrer plus tard, délettrer](doc:receipts/lettering)
- [Les écarts de règlement](doc:receipts/differences)
