# La réévaluation de fin d'exercice

Au 31 décembre, ce que l'entité détient ou doit en devises (comptes bancaires, créances clients, dettes fournisseurs) est réévalué au dernier taux connu. Vanguard calcule les écarts et les comptabilise en un clic.

**Qui :** un rôle qui comptabilise, avec le module Comptabilité.

## La carte de réévaluation

Elle apparaît dans **Comptabilité › Clôture**, dans la carte de l'exercice, dès que l'entité a des éléments en devises.

![La réévaluation des devises et son détail](shot:acc-revaluation)

1. L'en-tête dit l'état : *à faire · N élément(s)*, *taux manquant* ou *comptabilisée*, et l'**écart net**. Une puce signale les banques dont le solde en livres diffère du relevé.
2. **Détail** liste chaque élément : sa nature, son montant en devise, le **relevé** (pour une banque), le taux, la valeur **au livre**, la valeur **réévaluée**, l'**écart** et le compte.
3. Un taux manque : **Saisir les taux** ouvre [Les taux de change](doc:accounting/rates).
4. Cliquez **Comptabiliser la réévaluation**.

## Ce qui est passé dans les livres

Dans le journal des opérations diverses :

| Élément | Au 31 décembre | Au 1er janvier |
|---|---|---|
| Comptes bancaires en devises | la banque contre gain de change (778) ou perte de change (678) | — (définitif) |
| Créances et dettes en devises | le compte du tiers contre les écarts de conversion (485 pour un gain latent, 484 pour une perte latente) | contre-passation |

> [!warn] Attention
> - L'exercice suivant doit exister et sa période de janvier être ouverte : la contre-passation y est datée du 1er janvier.
> - Le taux utilisé est le dernier connu au 31 décembre : saisissez celui du 31 avant de comptabiliser.
> - Pour refaire une réévaluation, extournez **toutes** ses écritures (contre-passation comprise) dans [Journaux](doc:accounting/journals), puis comptabilisez à nouveau.
> - Les numéros de comptes indiqués sont ceux du plan mauritanien ; un autre plan utilise ses propres comptes.

## Voir aussi

- [Exercices et périodes](doc:accounting/closing)
- [Les taux de change](doc:accounting/rates)
