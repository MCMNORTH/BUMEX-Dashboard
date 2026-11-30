# Les virements internes

Un virement interne déplace de l'argent entre deux comptes de l'entité : deux banques, une banque et une caisse, ou deux devises (une cession de dollars contre des ouguiyas). Vanguard passe le virement et rapproche les deux lignes de relevé ensemble.

**Qui :** un rôle qui comptabilise, avec le module Trésorerie.

## Même devise

Une ligne dont le libellé contient *VIR INTERNE* ou *VIREMENT INTERNE* propose un bouton par autre compte : **Virement vers …** pour une sortie, **Virement depuis …** pour une entrée.

![Un versement d'espèces de la caisse vers la banque](shot:bank-transfer-same)

1. Cliquez le bouton du compte d'en face (ici **Virement depuis Caisse siège**).
2. C'est fait : le virement est passé et la ligne rapprochée — sans confirmation. Si l'autre compte a la ligne correspondante (même montant, en sens inverse, à 3 jours près), elle est rapprochée aussi.

Pour une ligne au libellé différent : **Affecter…** › **Virement interne**, puis le compte.

Une caisse n'a pas de relevé : un versement d'espèces se passe depuis la ligne de la banque, en choisissant la caisse.

## Deux devises

1. Sur la ligne, cliquez **Virement vers / depuis …** le compte en devise (le bouton porte **…** : il ouvre le formulaire), ou **Affecter…** › **Virement interne**.
2. **Venant du compte** (ou **Vers le compte**) : l'autre compte.
3. **Sa ligne de relevé** : la ligne de l'autre compte, en sens inverse, à 10 jours près. Choisissez-la : les deux lignes seront rapprochées ensemble. Sinon, tapez le **montant** parti ou arrivé.

   ![Une cession de dollars : les deux lignes et l'écart de change](shot:bank-transfer-fx)
4. L'écart entre le cours du jour et ce qui est réellement arrivé s'affiche. Une perte va en **perte de change** ou, si vous le choisissez, en **commission de cession** ; un gain va toujours en gain de change.
5. Cliquez **Comptabiliser**.

## Ce qui est passé dans les livres

| Cas | Écritures |
|---|---|
| Même devise | une écriture : le compte d'arrivée au débit, celui de départ au crédit |
| Deux devises | 1) le compte de **virements de fonds** (580001 chez BUMEX SA) au débit, la banque de départ au crédit, au cours du jour ; 2) la banque d'arrivée au débit pour ce qui est arrivé, le compte de virements au crédit pour la même contre-valeur : il revient à zéro ; l'écart va en perte de change (678), en commission de cession (635102 chez BUMEX SA) ou en gain de change (778) |

> [!tip] Bon à savoir
> - Le cours du jour vient de **Paramètres › Taux de change** : sans taux à la date, le virement est refusé.
> - Le compte de virements de fonds se règle dans **Comptabilité › Journaux · tiers › Comptes de paramétrage**.
> - Si vous tapez un montant au lieu de choisir la ligne d'en face, celle-ci reste à rapprocher.

## Voir aussi

- [Rapprocher le relevé](doc:bank/reconcile)
- [Comptes bancaires et caisses](doc:bank/accounts)
