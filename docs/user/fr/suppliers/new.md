# Saisir une facture fournisseur

Une facture reçue d'un fournisseur se saisit dans **Fournisseurs › Nouvelle facture**. Sous le premier seuil de l'entité (100 000 TTC par défaut), elle est comptabilisée tout de suite ; au-delà, elle attend une approbation.

**Qui :** le module Fournisseurs. Une facture comptabilisée à la saisie demande un rôle qui comptabilise (administrateur, associé, responsable administratif et financier, manager, comptable).

![Une facture fournisseur : les champs (1), le récapitulatif (2), l'enregistrement (3)](shot:sup-new)

## Saisir

1. Ouvrez **Fournisseurs › Nouvelle facture**.
2. Les champs **(1)** :
   - **Fournisseur** : sa retenue et son compte de charge par défaut sont repris.
   - **N° de facture du fournisseur** : celui imprimé sur sa facture.
   - **Date** et **délai** (vide : celui de la fiche) : l'échéance en découle.
   - **Montant HT** et sa **devise**. En devise, un champ **Taux** montre le taux de la table à la date (en grisé) ; tapez-en un pour en utiliser un autre. Sans taux en table et sans taux tapé, le champ passe au rouge et la facture ne s'enregistre pas.
   - **TVA** : le code de TVA, ou *Sans TVA*.
   - **Retenue à la source (que nous retenons)** : celle de la fiche, *Aucune*, *RAS-3 · 3 %* ou *RAS-15 · 15 %*.
   - **Compte de charge ou d'immobilisation** et **Libellé**.
3. Le **récapitulatif (2)** donne le HT, la TVA, le TTC, la retenue (reversée au Trésor) et le **net à payer au fournisseur**, l'approbation requise et l'écriture prévue.
4. **Enregistrer la facture (3)**.

| TTC (seuils par défaut) | Ce qui se passe |
|---|---|
| moins de 100 000 | comptabilisée à l'enregistrement |
| 100 000 ou plus | en attente d'approbation d'un manager |
| 500 000 ou plus | en attente d'approbation d'un associé |

Chaque entité fixe ses seuils dans les [Règles de gestion](doc:accounting/rules).

## Ce qui est passé dans les livres

Dans le journal des achats, à la date de la facture : la charge (HT) et la TVA déductible au débit ; le compte du fournisseur (net à payer) et la retenue à reverser au crédit. La facture reçoit son numéro interne (`FA2611-0001`).

> [!warn] Attention
> - Une même référence ne se saisit pas deux fois pour un fournisseur, même rejetée. Une facture fournisseur ne se modifie ni ne se supprime une fois enregistrée.
> - Le taux n'est jamais 1 par défaut : sans taux à la date, tapez-le, ou enregistrez-le d'abord dans les [Taux de change](doc:accounting/rates).
> - Un compte d'immobilisation (classe 2) ne crée pas le bien dans Immobilisations ; enregistrez-le aussi là-bas, sans écriture d'acquisition.

## Voir aussi

- [Approuver ou rejeter une facture](doc:suppliers/approval)
- [Régler les fournisseurs](doc:suppliers/pay)
