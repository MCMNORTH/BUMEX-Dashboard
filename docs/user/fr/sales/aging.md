# Balance âgée et relances

La **balance âgée** range ce que doivent les clients par ancienneté ; les **relances** proposent, pour chaque facture en retard, le niveau de relance qu'elle a atteint.

**Qui :** le module Clients.

## La balance âgée

![La balance âgée](shot:sales-aging)

1. Ouvrez **Clients › Balance âgée** (le nombre à côté de l'onglet compte les factures en retard).
2. Chaque client a ses montants **Non échu**, **1–30 j**, **31–90 j** et **90+ j** (en rouge), et son **Total**. Le total général est en monnaie de l'étage, au taux de chaque facture.
3. La carte de droite résume : factures ouvertes, en retard, au-delà de 90 jours.

Seules les factures **comptabilisées** y figurent.

## Les relances

![Les relances à faire](shot:sales-dunning)

1. Ouvrez **Clients › Relances**.
2. Chaque facture en retard propose un **niveau** et un **modèle** :

| Niveau | Retard | Modèle |
|---|---|---|
| 1 · Rappel courtois | 15 jours | Courriel + PDF |
| 2 · Mise en demeure | 45 jours | Courrier signé associé |
| 3 · Contentieux | 90 jours | Transfert BUMEX Avocats |

3. Envoyez la relance au client vous-même (courriel, courrier), puis cliquez **Envoyer** pour l'enregistrer.

> [!warn] Attention
> **Envoyer** n'envoie rien : il note la relance (son niveau et sa date) sur la facture, dont le statut de paiement affiche alors *· relance 1*. Chaque clic monte la facture d'un niveau : une facture très en retard reste dans la liste jusqu'à ce que son niveau rejoigne celui proposé.

## Voir aussi

- [Brouillon, validation, comptabilisation](doc:sales/lifecycle)
- [Enregistrer un encaissement](doc:receipts/record)
