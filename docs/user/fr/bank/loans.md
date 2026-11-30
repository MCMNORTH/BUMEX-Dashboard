# Les emprunts

L'onglet **Emprunts** suit chaque emprunt de l'entité : son échéancier (calculé, ou repris du tableau de la banque), ses échéances réglées et celles en retard. Régler une échéance la comptabilise.

**Qui :** le module Trésorerie. Créer un emprunt : administrateur, associé, responsable administratif et financier, comptable ou manager ; régler une échéance et comptabiliser le déblocage, un rôle qui comptabilise.

## La liste et l'échéancier

![Les emprunts (1), l'emprunt choisi (2) et l'échéance à régler (3)](shot:bank-loans)

1. Ouvrez **Trésorerie › Emprunts**. En tête **(1)** : les emprunts actifs, le capital restant dû, les échéances en retard et les intérêts restant à payer.
2. Chaque emprunt donne son prêteur, son montant, son taux, sa durée, sa méthode, les échéances réglées, le restant dû et la **prochaine échéance** (rouge si en retard, orange à moins de 30 jours).
3. Cliquez un emprunt **(2)** : son échéancier s'affiche dessous, avec le statut de chaque échéance (*réglée le…*, *en retard*, *à venir*). **Exporter (Excel)** le télécharge.

## Régler une échéance

Sur la prochaine échéance non réglée **(3)** : choisissez la **Date du règlement**, puis **Régler**. Les échéances se règlent dans l'ordre.

Écriture : le compte d'emprunt (capital), les intérêts et les frais au débit, la banque au crédit pour le total.

## Créer un emprunt

1. Cliquez **Nouvel emprunt**.

   ![Un nouvel emprunt et l'aperçu de son échéancier](shot:bank-loan-new)
2. Renseignez le **Prêteur**, la **Référence du contrat**, le **Compte bancaire** de déblocage et de prélèvement (il fixe la devise), le **Montant emprunté**, le **Taux annuel**, la **Durée (mois)**, la **Date de déblocage**, la **Périodicité** (mensuelle ou trimestrielle), la **Méthode** (*Annuités constantes* ou *Capital constant*) et les **Frais par échéance**.
3. **Échéancier** : *Calculé automatiquement*, ou *Saisi d'après le tableau de la banque* — tapez les échéances ou **Importer (Excel)** le tableau (colonnes Date, Capital, Intérêts, Frais).
4. Les comptes d'emprunt et d'intérêts et le journal sont ceux du paramétrage ; changez-les si besoin.
5. Laissez cochée **Comptabiliser le déblocage** pour passer l'arrivée des fonds (banque au débit, emprunt au crédit) à la date de déblocage.
6. Vérifiez l'**Aperçu de l'échéancier**, puis **Enregistrer l'emprunt**.

> [!warn] Attention
> - Une échéance réglée ne change plus ; un échéancier saisi à la main se modifie pour les échéances à venir (**Modifier l'échéancier**).
> - **Régler** demande confirmation (capital, intérêts, frais, date). Si la ligne de prélèvement est déjà importée, la case **Rapprocher avec la ligne du relevé du …** (cochée) la relie à l'échéance ; sinon, la ligne importée plus tard propose l'échéance dans le rapprochement. Ne l'affectez pas à l'emprunt : ce serait refusé.
> - Les chiffres en tête additionnent les emprunts de toutes les devises sans conversion.
> - Un emprunt avec des échéances réglées ne se supprime pas.

## Voir aussi

- [Rapprocher le relevé](doc:bank/reconcile)
- [La prévision de trésorerie](doc:bank/forecast)
