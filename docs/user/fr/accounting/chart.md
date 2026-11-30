# Le plan comptable

L'onglet **Plan comptable** montre le plan de l'entité et permet de le compléter : un modèle officiel, un compte à la main, ou un fichier Excel.

**Qui :** le module Comptabilité pour créer et modifier un compte. Appliquer un modèle : associé, responsable administratif et financier ou administrateur. Importer un fichier : eux, un comptable ou un manager.

## L'écran

![Le plan : le modèle (1), l'export (2), l'import (3), les vues (4), le formulaire (5)](shot:acc-coa)

- **Modèle (1)** : le plan actif et son nombre de comptes, et le choix d'un modèle — *Plan comptable mauritanien (ONEC)*, *Code général de normalisation comptable (Maroc)*, *SYSCOHADA révisé*.
  - **Compléter avec ce plan** ajoute les comptes du modèle qui manquent (sans journaux ni paramétrage).
  - **Remplacer (entité vierge)** installe le modèle complet (comptes, codes taxe, paramétrage, journaux) ; seulement tant que l'entité n'a aucune écriture.
- **Vues (4)** : *Comptes mouvementés*, *Non mouvementés*, *Comptes auxiliaires* (ceux des clients et fournisseurs, avec leur collectif), *Tout le plan* ; un filtre par numéro ou intitulé et par classe.

## Créer ou modifier un compte

Dans le formulaire **(5)** (cliquez une ligne pour modifier son compte) :

1. **Numéro** : 3 à 8 chiffres, présenté sur 6 (`6281` devient `628100`). Les racines à 2 chiffres sont réservées au référentiel.
2. **Intitulé** et **Intitulé (EN)**.
3. **Type** : Actif, Passif, Capitaux propres, Produit, Charge.
4. **Dimension requise** : Aucune, Client, Fournisseur ou Mission.
5. **Imputable** (accepte des écritures) et, pour un compte existant, **Actif** (proposé dans les saisies) : décocher *Actif* désactive le compte.
6. **Créer** ou **Enregistrer**.

Un compte mouvementé ne se supprime pas : désactivez-le. Les comptes auxiliaires suivent leur client ou leur fournisseur.

## Exporter et importer avec Excel

1. **Exporter le plan (Excel) (2)** télécharge le plan ; **Télécharger le modèle Excel** donne un fichier vierge avec trois exemples.
2. Complétez le fichier (colonnes Numéro, Intitulé, Intitulé (EN), Classe, Type, Imputable, Dimension, Actif).
3. **Importer un fichier Excel… (3)** : Vanguard contrôle le fichier avant tout changement.

   ![Le contrôle d'un import](shot:acc-coa-import)
4. Le contrôle compte ce qui sera **créé**, **modifié** ou **inchangé**, liste les **erreurs bloquantes** (numéro invalide, intitulé manquant, doublon, classe incohérente…) et les **avertissements**, et montre les changements.
5. **Appliquer N changement(s)** quand il n'y a plus d'erreur.

L'import ne supprime jamais un compte et ne change jamais un numéro.

## Voir aussi

- [Journaux et comptes des tiers](doc:accounting/setup)
- [Saisir une écriture](doc:accounting/entry)
