# Grand livre et balance

Le **grand livre** donne les mouvements d'un compte sur l'exercice ; la **balance** donne le total de chaque compte et s'exporte vers Excel.

**Qui :** le module Comptabilité.

## Le grand livre

![Le grand livre d'un compte](shot:acc-gl)

1. Ouvrez **Comptabilité › Grand livre**.
2. Choisissez le **Compte** (numéro ou nom). Un compte collectif (clients, fournisseurs) inclut ses comptes auxiliaires.
3. Chaque mouvement donne la date, le journal et le numéro, le libellé, le débit, le crédit et le **solde** cumulé ; en haut à droite, le solde de l'exercice.

## La balance

![La balance de l'exercice : le détail des tiers (1) et l'export (2)](shot:acc-tb)

1. Ouvrez **Comptabilité › Balance**. La puce dit si elle est *Équilibrée*.
2. Chaque compte mouvementé dans l'exercice donne son débit, son crédit et son solde.
3. **Détail des comptes auxiliaires (1)** : cochée, chaque client et chaque fournisseur a sa ligne ; décochée, ils sont regroupés sur leur compte collectif.
4. **Exporter (CSV pour Excel) (2)** télécharge la balance (`balance-2026.csv`), à ouvrir dans Excel.

Les deux suivent l'**exercice** choisi dans la barre de titre.

> [!note]
> - Le grand livre et la balance partent de zéro à chaque exercice : la clôture ne passe pas d'à-nouveaux.
> - Le grand livre ne s'exporte pas ; le fichier de la balance a un en-tête en français et des montants à point décimal.

## Voir aussi

- [Les journaux et l'extourne](doc:accounting/journals)
- [Exercices et périodes](doc:accounting/closing)
