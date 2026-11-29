# Importer un relevé

Les lignes du relevé de la banque entrent dans Vanguard par un fichier CSV ou un copier-coller : chacune devient une ligne **à traiter** dans le rapprochement.

**Qui :** le module Trésorerie.

## Importer

![L'import : le compte (1), le relevé collé (2), l'aperçu (3), Importer (4)](shot:bank-import)

1. Ouvrez **Trésorerie › Import relevé**.
2. Choisissez le **compte (1)** (les caisses n'ont pas de relevé).
3. **Choisir un fichier…** (CSV ou texte, 5 Mo au plus), ou collez les lignes dans la zone **(2)**, une par ligne : `date;libellé;montant` et, en option, `;référence`.
   - Date `JJ/MM/AAAA` ou `AAAA-MM-JJ`.
   - Montant signé : positif pour une entrée, négatif pour une sortie ; virgule ou point pour les décimales (`1 234,56`, `1.250,50`, `(500)` pour une sortie).
   - Séparateur `;` (ou `,` si la ligne n'a pas de `;`).

   **Exemple** remplit trois lignes de démonstration.
4. Vérifiez le compteur *N ligne(s) reconnue(s)* et l'**Aperçu (3)** : une ligne déjà importée sur ce compte porte *déjà importée*, une ligne répétée dans le fichier *2ᵉ fois dans le fichier*.
5. Si vous avez le relevé papier, saisissez son **Solde de clôture** : Vanguard vérifie *solde précédent + lignes nouvelles = solde de clôture* (*concorde*). En cas d'écart, l'import attend que vous cochiez **Importer quand même** (l'écart reste à expliquer).
6. Cliquez **Importer (4)**. Les lignes partent dans **Rapprochement › À traiter**. Le **Compte rendu de l'import** liste les lignes écartées et pourquoi : en-tête, illisible (colonnes, date, montant) ou doublon.

Rien n'est passé dans les livres à l'import.

> [!tip] Bon à savoir
> - Une ligne identique à une ligne déjà importée sur ce compte (même date, montant, libellé et référence) est écartée comme doublon : réimporter un relevé ne double rien. Deux lignes identiques dans le même fichier sont deux opérations et sont importées toutes les deux.
> - Le solde de clôture est comparé au dernier relevé importé sur ce compte : importer un relevé plus ancien, ou après avoir supprimé des lignes, montre un écart.

## Voir aussi

- [Rapprocher le relevé](doc:bank/reconcile)
