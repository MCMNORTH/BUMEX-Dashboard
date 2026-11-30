# Saisir une écriture

L'onglet **Saisie** passe une écriture à la main : la date, le journal, le libellé, la devise, puis les lignes au débit et au crédit. Elle peut rester en brouillon ou être comptabilisée.

**Qui :** le module Comptabilité pour saisir et garder un brouillon ; comptabiliser demande un rôle qui comptabilise (administrateur, associé, responsable administratif et financier, manager, comptable) — et, dans une période en clôture douce, un associé, le responsable administratif et financier ou l'administrateur.

## Saisir

![Une écriture : l'en-tête (1), les lignes (2), l'équilibre (3), les boutons (4), les brouillons (5)](shot:acc-entry)

1. Ouvrez **Comptabilité › Saisie**. En haut à droite, l'exercice et l'état de la période de la date (ouverte, clôture douce, verrouillée).
2. **En-tête (1)** :
   - **Date** : dans une période ouverte.
   - **Journal** : les opérations diverses (OD) par défaut.
   - **Libellé** : la pièce ou la référence ; vide, *Écriture manuelle*.
   - **Devise · Taux** : pour une autre devise que celle de l'entité, le taux de la date est repris de **Paramètres › Taux de change** et suit la date tant que vous ne le changez pas. Sans taux enregistré, le champ reste vide et en rouge : saisissez celui de l'écriture.
3. **Lignes (2)** : pour chacune, le **compte** (tapez le numéro ou le nom : `6331` trouve `633100`), le **libellé de ligne** (vide, celui de l'écriture), le **débit** ou le **crédit**. Un compte qui exige un client, un fournisseur ou une mission fait apparaître son choix dans la colonne **Dimension**. **+ ligne** en ajoute une, **×** la retire.
4. **Total (3)** : *équilibrée* en vert, sinon *déséquilibrée* avec l'écart. Un bandeau orange dit ce qui empêche de comptabiliser.
5. **Boutons (4)** : **Garder en brouillon**, ou **Comptabiliser** (actif quand tout est en ordre).

## Les raccourcis

| Touche | Effet |
|---|---|
| [[Tab]] | cellule suivante |
| [[Ctrl+D]] | dupliquer la ligne |
| [[F2]] | équilibrer sur la ligne : y met le montant qui manque |
| [[Ctrl+S]] | garder en brouillon |
| [[Ctrl+Entrée]] | comptabiliser |

Sur Mac, [[⌘]] remplace [[Ctrl]].

## Les brouillons

La carte **Brouillons (5)** liste les brouillons de l'entité, avec ce qui les empêche d'être comptabilisés. **Comptabiliser** les passe ; **Supprimer** les efface tout de suite, sans confirmation. Pour modifier un brouillon, utilisez **Modifier le premier brouillon** dans l'onglet [Journaux](doc:accounting/journals).

À la comptabilisation, l'écriture reçoit son numéro dans le journal (continu sur l'exercice) et son sceau ([L'intégrité des journaux](doc:accounting/integrity)) : elle ne se modifie plus, elle s'[extourne](doc:accounting/journals).

> [!warn] Attention
> - Les écritures des autres modules (factures, encaissements, banque, paie, amortissements…) se passent d'elles-mêmes : ne les ressaisissez pas.

## Voir aussi

- [Les journaux et l'extourne](doc:accounting/journals)
- [Exercices et périodes](doc:accounting/closing)
