# Le registre et la fiche d'un bien

Le **registre** liste les immobilisations de l'entité avec leur valeur, leurs amortissements et leur valeur nette ; la **fiche** d'un bien donne son plan d'amortissement et ses écritures.

**Qui :** le module Immobilisations ; modifier une fiche ou céder un bien, administrateur, associé, responsable administratif et financier, comptable ou manager.

## Le registre

![Le registre des immobilisations](shot:assets-register)

Ouvrez **Immobilisations › Registre**. En tête : les biens en service, la valeur brute, les amortissements cumulés (et le pourcentage amorti) et la valeur nette comptable. Chaque bien donne son code, sa catégorie, sa date d'acquisition, sa valeur, sa durée et son taux, sa méthode, ses amortissements cumulés, sa VNC, la dotation de l'année, son avancement et son statut ; un second tableau regroupe par catégorie. **Exporter (Excel)** télécharge le registre.

## La fiche d'un bien

Cliquez un bien dans le registre.

![La fiche d'un bien : Modifier (1) et ses écritures (2)](shot:assets-sheet)

- Les informations du bien : désignation, série, catégorie et comptes, acquisition, valeurs, durée et taux, période d'amortissement, cumul et valeur nette.
- Le **plan d'amortissement**, année par année : VNC de début, dotation, cumul, VNC de fin et *Comptabilisée* (*oui*, *à venir*, ou *à régulariser* pour une année passée sans dotation).
- **Écritures liées (2)** : l'acquisition et les dotations du bien.

## Modifier

**Modifier (1)** permet de changer la désignation, la série, la localisation, le **statut** (*En service*, *En cours*), les notes et, tant qu'aucune dotation n'est comptabilisée, la durée, la méthode et le début d'amortissement. La catégorie, la valeur et la date d'acquisition ne changent pas.

## Céder ou mettre au rebut un bien

Un bien vendu, donné ou jeté sort par la carte **Céder ou mettre au rebut**, à droite de sa fiche.

![La carte Céder ou mettre au rebut, remplie](shot:assets-dispose)

1. **Date de sortie** : aujourd'hui ou avant, pas avant l'acquisition.
2. **Prix de cession** : 0 pour un bien mis au rebut.
3. Avec un prix, **Encaissé sur** : le compte bancaire ou la caisse qui a reçu l'argent, ou *À recevoir* (une créance sur cession, encaissée plus tard).
4. **Motif**, si utile.
5. Vérifiez les montants en dessous : la dotation de l'année jusqu'à la date, les amortissements cumulés, la valeur nette comptable et la **plus-value** ou la **moins-value**.
6. **Céder** (ou **Mettre au rebut**), puis confirmez.

Le bien passe à *Cédé · sorti* : il quitte les totaux et les dotations. La carte donne ensuite les montants de la cession et son écriture.

![La carte d'un bien cédé : prix, valeur nette, moins-value et écriture](shot:assets-disposed)

### Ce qui est passé dans les livres

Une écriture dans le journal des immobilisations, à la date de sortie :

- la dotation de l'année jusqu'à la date (le mois de la cession compte) : dotation D, compte d'amortissement C ;
- le compte d'amortissement D (tout le cumul) et le compte d'immobilisation C (sa valeur) : le bien sort ;
- le prix : le compte bancaire D, ou les créances sur cessions (462) D ;
- l'écart entre le prix et la valeur nette comptable : plus-value de cession (840) C ou moins-value (849) D. Sur un plan SYSCOHADA, la valeur comptable va au 81 D et le prix au 82 C.

### Annuler une cession

**Annuler la cession**, sur la carte, demande un motif : l'écriture est extournée à sa date, la dotation de l'année est reprise et le bien revient en service. L'onglet Journaux renvoie ici.

## Supprimer un bien

**Supprimer** n'est possible que pour un bien sans écriture (ni acquisition passée, ni dotation) ; sinon, cédez-le. Voir [Supprimer, et les demandes de suppression](doc:start/deleting).

## Voir aussi

- [Les dotations de l'exercice](doc:assets/depreciation)
- [Enregistrer une immobilisation](doc:assets/new)
