# Alertes et chiffres de l'entité

Trois endroits disent comment va une entité : ses **voyants** dans la liste des entités, le bloc **Alertes** et le bloc **Finances** de sa vue d'ensemble. Tous mènent, d'un clic, à la page où l'on agit.

**Qui :** chacun voit les voyants, alertes et chiffres des modules qui lui sont ouverts dans l'entité (Paramètres › Permissions). Les chiffres financiers demandent la Comptabilité ou la Trésorerie.

## Les voyants des entités

Dans le menu **Entités du groupe** (cliquez l'entité en haut de la navigation), chaque entité porte jusqu'à quatre voyants :

![Les voyants de l'entité ouverte](shot:start-alerts-lamps)

| Voyant | Mesure | Ouvert à qui a |
|---|---|---|
| **T** | la trésorerie face au seuil de l'entité | la Trésorerie |
| **C** | les créances échues (et celles de plus de 90 jours) | les Clients |
| **M** | les missions en retard | tous ceux qui voient l'entité |
| **É** | les écritures en brouillon et les lignes de relevé à rapprocher | la Comptabilité |

Vert : rien à signaler. Orange : à surveiller. Rouge : à traiter. Survolez un voyant : il affiche ce qu'il mesure et le chiffre de l'entité.

## Les blocs Alertes et Finances

Ouvrez la **Vue d'ensemble** et descendez jusqu'aux blocs **Alertes** et **Finances**.

![Les alertes et les chiffres de l'entité](shot:start-alerts-blocks)

### Alertes

Chaque ligne est une chose à traiter ; cliquez-la pour ouvrir la bonne page.

| Alerte | Ouvre |
|---|---|
| Factures échues (dont plus de 90 jours) | Clients › Factures |
| Trésorerie sous le seuil | Trésorerie › Comptes |
| Lignes de banque à rapprocher | Trésorerie › Rapprochement |
| Écritures en brouillon | Comptabilité › Journaux |
| Factures fournisseurs à approuver | Fournisseurs › Factures |
| Missions en retard | Missions |
| Périodes en clôture douce à verrouiller | Comptabilité › Clôture |
| Tâches en retard | Tâches |
| Dossiers terminés à archiver, boîtes en fin de conservation | Archives |
| Échéances d'emprunt à enregistrer | Trésorerie › Emprunts |
| Paie du mois non comptabilisée | Ressources humaines › Paie |
| Demandes de suppression à décider | Paramètres › Demandes de suppression |

Un point rouge signale ce qui presse, un point orange ce qui attend.

### Finances

| Chiffre | Ce qu'il montre | Ouvre |
|---|---|---|
| **Trésorerie** | le solde des comptes de banque et de caisse | Trésorerie |
| **Créances échues** | le montant des factures échues et leur nombre | Clients › Factures |
| **Écritures en brouillon** | les écritures à finir | Comptabilité |
| **Chiffre d'affaires · exercice** | les ventes comptabilisées de l'exercice en cours | Comptabilité › Balance |
| **Résultat · exercice** | produits moins charges de l'exercice en cours (en rouge s'il est négatif) | Comptabilité › Balance |
| **Créances clients** | tout ce que les clients doivent encore | Clients › Balance âgée |
| **Dettes fournisseurs** | tout ce qui reste à payer aux fournisseurs | Fournisseurs › À payer |

> [!tip] Bon à savoir
> Les montants sont dans la devise de l'entité et ne comptent que ce qui est comptabilisé : une facture en brouillon n'y est pas encore.

## Voir aussi

- [La vue d'ensemble de l'entité](doc:start/overview)
- [Rôles et modules : qui voit quoi](doc:start/access)
