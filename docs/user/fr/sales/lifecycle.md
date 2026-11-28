# Brouillon, validation, comptabilisation

Une facture passe par quatre états : **brouillon**, **validée** (numérotée, figée), **comptabilisée** (dans les livres) et **payée**. La liste des factures montre où en est chacune, en deux colonnes : sa comptabilité et son paiement.

**Qui :** le module Clients pour voir, modifier, valider ; un rôle qui comptabilise pour comptabiliser ; administrateur ou associé pour supprimer un brouillon (les autres rôles le demandent).

## La liste des factures

![La liste des factures : les filtres (1), les colonnes Comptabilité (2) et Paiement (3), les boutons d'une ligne (4)](shot:sales-list)

1. **Filtres (1)** : *Toutes*, *Ouvertes* (comptabilisées avec un reste dû), *En retard*, *Brouillons*, *Non comptabilisées* (validées mais pas dans les livres), *Payées*. Chacun affiche son nombre.
2. **Comptabilité (2)** :
   - **Comptabilisée** (vert) : l'écriture est passée.
   - **Non comptabilisée** (orange vif) : validée et numérotée, mais pas encore dans les livres. C'est une anomalie à régler : comptabilisez-la.
   - **Non comptabilisée** (gris) : un brouillon.
3. **Paiement (3)** :
   - **Brouillon** (gris).
   - **Non payée** ou **Partiellement payée** : orange pâle avant l'échéance, **orange vif une fois échue** ; après une relance, *· relance 1*.
   - **Payée** (vert).
   - **Soldée par avoir** (gris) : annulée par un avoir, sans encaissement.
4. **Boutons d'une ligne (4)**, selon l'état :

| État | Boutons |
|---|---|
| Brouillon | Aperçu · Modifier · Valider · Comptabiliser · Supprimer |
| Validée | Aperçu · Comptabiliser |
| Comptabilisée, avec un reste dû | Aperçu · Encaisser · Avoir |
| Payée | Aperçu |

Les colonnes **Reste dû** et **Retard** (en jours, orange jusqu'à 30, rouge au-delà) complètent la ligne. La liste est triée de la plus récente à la plus ancienne.

## Modifier un brouillon

1. Cliquez **Modifier** sur la ligne du brouillon.
2. L'onglet devient **Modifier le brouillon** : changez ce qu'il faut, puis **Garder en brouillon**, **Valider** ou **Comptabiliser**. **Annuler** revient à la liste sans rien changer.

![Un brouillon ouvert pour modification](shot:sales-edit-draft)

Une facture validée ou comptabilisée ne se modifie plus : elle se corrige par un [avoir](doc:sales/credit-notes).

## Supprimer un brouillon

Seul un brouillon se supprime : **Supprimer** sur sa ligne, puis le motif. Voir [Supprimer, et les demandes de suppression](doc:start/deleting).

## Ce que fait chaque étape

| Étape | Ce qui se passe |
|---|---|
| **Valider** | la facture reçoit son numéro (ou garde celui tapé) et se fige ; rien n'est passé dans les livres |
| **Comptabiliser** | l'écriture est passée dans le journal des ventes (voir [Créer une facture](doc:sales/new)) ; un brouillon est validé au passage |
| **Payée** | par les encaissements lettrés, un avoir, ou un écart soldé |

## Voir aussi

- [Créer une facture](doc:sales/new)
- [Enregistrer un encaissement](doc:receipts/record)
