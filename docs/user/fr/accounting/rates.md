# Les taux de change

Les taux de change sont communs au groupe et se tiennent dans **Paramètres › Taux de change** : un taux par paire de devises et par jour, saisi à la main ou importé du fichier de la BCM.

**Qui :** tout le monde les consulte. Saisir, importer ou supprimer : administrateur, associé, responsable administratif et financier, comptable ou manager, avec le module Comptabilité.

## La page

![Les taux : les derniers taux (1), la saisie (2), l'import (3)](shot:acc-rates)

En tête **(1)**, les derniers taux EUR/MRU et USD/MRU et le nombre de taux enregistrés. Dessous, la liste filtrable par **paire** et par **année** ; *écriture comptabilisée* signale un taux qui a servi.

## Saisir un taux

Dans la carte **Nouveau taux (2)** :

1. **Devise**, **Vers** (la devise d'une entité), **Date**.
2. **1 EUR = ? MRU** : le taux.
3. **Source** (BCM par défaut).
4. **Enregistrer**.

Un taux par paire et par jour : en saisir un autre le même jour le remplace. **Modifier** corrige un taux ; **Supprimer** l'efface (sans confirmation), sauf s'il a servi à une écriture comptabilisée.

## Importer les taux de la BCM

1. Téléchargez le fichier des cours sur le site de la BCM (historique annuel ou export du site), ou préparez un tableau Date · Devise · Taux.
2. Dans la carte **Importer (3)**, choisissez le fichier (.xlsx, .xls ou .csv).
3. Vanguard dit ce qu'il a reconnu ; cochez les devises (EUR et USD par défaut) et la période **Du / Au**.
4. **Importer N taux** : ils sont ajoutés, ou remplacent ceux du même jour.

Les cours d'avant 2018 (anciennes ouguiyas) sont écartés ; le dirham est ramené à l'unité.

## Quel taux sert quand

| Opération | Taux |
|---|---|
| Facture client | celui saisi sur la facture |
| Encaissement, règlement fournisseur, ligne de banque, virement | celui du jour de l'opération |
| Facture fournisseur | celui de sa date |
| Écriture saisie à la main | proposé à sa date, modifiable |
| Réévaluation de fin d'exercice | le dernier connu au 31 décembre |

Le taux d'un jour sans cours est le dernier connu avant. Sans aucun taux, l'opération est refusée.

> [!note]
> Corriger un taux ne change pas les écritures déjà passées : elles gardent leur propre taux.

## Voir aussi

- [La réévaluation de fin d'exercice](doc:accounting/revaluation)
- [Les virements internes](doc:bank/transfers)
