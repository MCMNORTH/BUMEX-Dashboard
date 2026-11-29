# Les dotations de l'exercice

L'onglet **Dotations** calcule la dotation aux amortissements de l'exercice pour chaque bien et la comptabilise en une écriture.

**Qui :** un rôle qui comptabilise (administrateur, associé, responsable administratif et financier, manager, comptable), avec le module Immobilisations.

![Les dotations de l'exercice : les chiffres (1) et la comptabilisation (2)](shot:assets-yearend)

## Calculer et comptabiliser

1. Ouvrez **Immobilisations › Dotations**. L'exercice est celui choisi dans la barre de titre.
2. En tête **(1)** : la dotation prévue, ce qui est déjà comptabilisé, le reste à comptabiliser et le nombre de biens.
3. Le tableau donne, pour chaque bien, sa valeur, sa dotation prévue, ce qui est comptabilisé, ce qui reste et sa VNC après ; un second tableau récapitule par catégorie. **Exporter la simulation (Excel)** la télécharge.
4. Dans la carte de droite **(2)**, choisissez la **date de l'écriture** (dans l'exercice ; par défaut la fin d'exercice si elle est passée, sinon aujourd'hui), puis **Comptabiliser**.

## Comment c'est calculé

- Par année civile, au prorata des mois ; le mois de mise en service compte en entier ; la dernière année absorbe les arrondis.
- *Dégressif* : coefficient 1,5 jusqu'à 4 ans, 2 jusqu'à 6 ans, 2,5 au-delà ; le calcul passe en linéaire quand c'est plus favorable.
- Sont compris les biens *En service* mis en service avant la fin de l'exercice ; pas les biens *En cours* ni les terrains. Un bien cédé a reçu sa dotation de l'année jusqu'à la date avec [sa cession](doc:assets/sheet).

## Ce qui est passé dans les livres

Une écriture dans le journal des immobilisations (IM), *Dotations aux amortissements 2026* : pour chaque bien, la dotation au débit (680, ou le compte de sa catégorie) et le compte d'amortissement de sa catégorie au crédit.

## Comptabiliser à nouveau, annuler

- Un bien enregistré après l'écriture de l'année : **Comptabiliser** à nouveau ne passe que ce qui reste (une seconde écriture) ; rien n'est compté deux fois.
- Les écritures de l'année sont listées sous la carte, avec **Annuler** : indiquez le motif ; l'écriture est extournée à sa date, les biens reprennent leurs amortissements d'avant et l'exercice se comptabilise à nouveau. La dotation d'une cession s'annule avec la cession, pas ici. Les écritures d'un exercice clôturé ne s'annulent plus.

> [!warn] Attention
> - Comptabilisez quand tous les biens de l'année sont enregistrés : la dotation de l'année entière est passée, même si la date est antérieure au 31 décembre.
> - Une année passée sans dotation (*à régulariser*) ne se rattrape que depuis son propre exercice, s'il existe et est ouvert.

## Voir aussi

- [Le registre et la fiche d'un bien](doc:assets/sheet)
- [Exercices et périodes](doc:accounting/closing)
