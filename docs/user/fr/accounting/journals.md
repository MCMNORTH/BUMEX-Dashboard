# Les journaux et l'extourne

L'onglet **Journaux** liste les écritures de l'exercice choisi, tous journaux confondus ; un clic sur une ligne en montre le détail. Une écriture comptabilisée ne se modifie pas : elle s'**extourne**.

**Qui :** le module Comptabilité ; extourner demande un rôle qui comptabilise.

## La liste

![Les écritures, une extournée (1) et le bouton Extourner (2)](shot:acc-journals)

1. Ouvrez **Comptabilité › Journaux**. L'exercice est celui choisi dans la barre de titre.
2. Filtrez par **journal** et par **statut** (*Brouillons*, *Comptabilisées*, *Extournées*).
3. Chaque ligne donne le journal et le numéro, la date, le libellé, la **source** (le module qui l'a passée), le montant, le statut et l'**intégrité** (*Chaîne intacte* ou *Chaîne rompue*).
4. Cliquez une ligne : ses lignes s'affichent (compte, libellé, dimension, débit, crédit, devise et taux), avec la date et l'auteur de la comptabilisation et le début de son sceau.

**Modifier le premier brouillon** ouvre dans la Saisie le premier brouillon de la liste filtrée (filtrez *Brouillons* et le journal pour choisir lequel).

La liste montre au plus 200 écritures : filtrez pour retrouver les autres.

## Extourner une écriture

1. Cliquez la ligne de l'écriture, puis **Extourner (2)**.
2. Indiquez le **Motif de l'extourne**, puis **Extourner**.

   ![L'extourne d'une écriture](shot:acc-reverse)

Une écriture inverse est passée **à la date du jour**, dans le même journal, libellée *Extourne de …* ; l'écriture d'origine passe à *Extournée*.

## Les écritures des autres modules

Une écriture qu'un module corrige lui-même ne s'extourne pas ici ; Vanguard indique où la corriger :

| Écriture | Se corrige par |
|---|---|
| Une facture client | un [avoir](doc:sales/credit-notes) |
| Un lettrage, un écart de règlement | le [délettrage](doc:receipts/lettering) de l'encaissement |
| Une ligne de relevé (affectation, règle, attente, virement) | le [dérapprochement](doc:bank/undo) de la ligne |
| La paie d'un mois | **Annuler la paie** dans [RH › Paie](doc:hr/payroll) |
| Les dotations de l'exercice | **Annuler** dans [Immobilisations › Dotations](doc:assets/depreciation) |
| Une cession | **Annuler la cession** sur [la fiche du bien](doc:assets/sheet) |

Les autres (encaissement, réévaluation, échéance d'emprunt…) s'extournent ici ; la fenêtre rappelle que leur document d'origine ne change pas.

> [!warn] Attention
> L'extourne est datée d'aujourd'hui : elle est refusée si la période du jour est verrouillée ou l'exercice clôturé.

## Voir aussi

- [Saisir une écriture](doc:accounting/entry)
- [Grand livre et balance](doc:accounting/ledger)
