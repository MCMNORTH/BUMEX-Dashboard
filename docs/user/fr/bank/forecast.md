# La prévision de trésorerie

L'onglet **Prévision** projette la trésorerie de l'entité sur 13 semaines, à partir de ce qui est déjà dans Vanguard : rien n'est à saisir.

**Qui :** le module Trésorerie.

## Lire la prévision

![La prévision sur 13 semaines](shot:bank-forecast)

Ouvrez **Trésorerie › Prévision**. Le graphique montre le solde prévu semaine par semaine, avec la ligne du **seuil** de l'entité ; une semaine sous le seuil est en orange. Le tableau à droite donne, pour chaque semaine, les **Entrées**, les **Sorties** et le **Solde**.

## Ce qui est compté

| Élément | Comment |
|---|---|
| Point de départ | le solde de tous les comptes bancaires et caisses dans les livres |
| Entrées | les factures clients ouvertes, à leur échéance ; celles déjà en retard, à 60 % en semaine 2 |
| Sorties | les factures fournisseurs approuvées non réglées, à leur échéance ; celles en retard, en semaine 1 |
| Paie | le coût de la dernière paie comptabilisée, la semaine du 28 de chaque mois |

Les semaines commencent aujourd'hui (pas le lundi).

> [!warn] Attention
> La prévision ne compte pas les échéances d'emprunt, les impôts ni les autres charges récurrentes : gardez-les en tête en la lisant.

## Voir aussi

- [Comptes bancaires et caisses](doc:bank/accounts)
- [Les emprunts](doc:bank/loans)
