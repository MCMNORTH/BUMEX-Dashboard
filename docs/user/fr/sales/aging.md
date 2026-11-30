# Balance âgée et relances

La **balance âgée** range ce que doivent les clients par ancienneté ; les **relances** proposent, pour chaque facture en retard, le niveau de relance qu'elle a atteint.

**Qui :** le module Clients.

## La balance âgée

![La balance âgée](shot:sales-aging)

1. Ouvrez **Clients › Balance âgée** (le nombre à côté de l'onglet compte les factures en retard).
2. Chaque client a ses montants **Non échu**, **1–30 j**, **31–90 j** et **90+ j** (en rouge), et son **Total**. Le total général est en monnaie de l'entité, au taux de chaque facture.
3. La carte de droite résume : factures ouvertes, en retard, au-delà de 90 jours.

Seules les factures **comptabilisées** y figurent.

## Les relances

![Les relances : Envoyer par e-mail (1) et Noter comme envoyée (2)](shot:sales-dunning)

1. Ouvrez **Clients › Relances**. Chaque facture comptabilisée en retard de 15 jours ou plus est listée : client et e-mail de sa fiche, facture, reste dû, échéance, retard, **niveau**, dernière relance et **modèle**.
2. Le niveau suit le retard, le même pour toutes les entités :

| Niveau | Retard | Modèle |
|---|---|---|
| 1 · Rappel courtois | 15 jours | Courriel + PDF |
| 2 · Mise en demeure | 45 jours | Courrier signé associé |
| 3 · Contentieux | 90 jours | Transfert BUMEX Avocats |

3. **Envoyer par e-mail (1)** note la relance (niveau et date) et ouvre votre messagerie avec le message prêt, adressé à l'e-mail de la fiche client, dans la langue de la facture : numéro et date, échéance, jours de retard, reste dû et lien de la facture ; le ton se durcit aux niveaux 2 et 3. Vérifiez-le et envoyez-le.
4. **Noter comme envoyée (2)** note une relance faite par courrier ou par téléphone, sans e-mail.

Sans e-mail sur la fiche, **Envoyer par e-mail** est grisé : ajoutez-le dans [la fiche du client](doc:sales/customers). La facture affiche ensuite *· relance N* dans sa colonne Paiement.

> [!warn] Attention
> L'e-mail part de votre messagerie, pas de Vanguard : la relance est notée dès le clic, même si le message n'est pas envoyé. Une facture de moins de 15 jours de retard, ou déjà soldée, ne se relance pas.

## Voir aussi

- [Brouillon, validation, comptabilisation](doc:sales/lifecycle)
- [Enregistrer un encaissement](doc:receipts/record)
