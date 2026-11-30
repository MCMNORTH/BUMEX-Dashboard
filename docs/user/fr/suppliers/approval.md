# Approuver ou rejeter une facture

Une facture fournisseur à partir du premier seuil de l'entité (100 000 TTC par défaut) attend une **approbation** avant d'être comptabilisée. Celui qui l'a saisie ne l'approuve pas lui-même.

**Qui :** approuver ou rejeter, un manager (entre les deux seuils ; 100 000 et 500 000 TTC par défaut), un associé, le responsable administratif et financier ou l'administrateur (au-delà). Les comptables n'approuvent pas : séparation des tâches. Celui qui a saisi une facture peut aussi la retirer en la rejetant.

![Une facture à approuver : Approuver (1), Rejeter (2), le détail (3)](shot:sup-invoices)

## Approuver

1. Ouvrez **Fournisseurs › Factures** et filtrez **À approuver** (le nombre est aussi sur l'onglet et dans la navigation).
2. Cliquez la ligne pour voir son **détail (3)** : montants, compte de charge, qui l'a préparée (son nom), le niveau d'approbation.
3. Cliquez **Approuver (1)** : la facture est comptabilisée, à sa date.

Un bouton **Approuver** grisé dit pourquoi au survol : votre rôle ne suffit pas pour ce montant, ou vous avez saisi la facture.

## Rejeter

1. Cliquez **Rejeter (2)**.
2. Indiquez le **Motif du rejet**, puis **Rejeter**.

   ![Le rejet d'une facture](shot:sup-reject)

Rien n'est comptabilisé ; la facture passe à *Rejetée*. Un bouton **Rejeter** grisé dit pourquoi au survol.

## Les filtres et statuts

*Toutes*, *À approuver*, *À payer* (comptabilisées, réglées ou non en partie), *Payées*, *Rejetées*. Statuts : **À approuver**, **Comptabilisée**, **Payée**, **Rejetée**.

> [!tip] Bon à savoir
> - Les seuils, et si une entité tenue par une seule personne laisse le préparateur approuver, se règlent dans **Comptabilité › Journaux · tiers › Règles de gestion** ([Règles de gestion et comptes de paramétrage](doc:accounting/rules)).
> - L'écriture est datée de la facture, même approuvée plus tard : une période verrouillée bloque l'approbation.
> - Une facture rejetée garde sa référence : elle ne se ressaisit pas sous le même numéro.

## Voir aussi

- [Saisir une facture fournisseur](doc:suppliers/new)
- [Régler les fournisseurs](doc:suppliers/pay)
