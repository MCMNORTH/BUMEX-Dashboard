# Règles de gestion et comptes de paramétrage

Deux cartes de **Comptabilité › Journaux · tiers** règlent des choix de gestion de l'entité : le seuil des écarts de règlement, qui approuve les factures fournisseurs, et les comptes de quelques opérations.

**Qui :** associé, responsable administratif et financier ou administrateur ; les autres voient les valeurs sans pouvoir les changer.

![Les règles de gestion et les comptes de paramétrage](shot:acc-rules)

## Règles de gestion

- **Seuil des écarts de règlement** (de 0 à 100 000, dans la devise de l'entité ; 500 par défaut) : un reste dû ou un trop-perçu jusqu'à ce montant est proposé à l'administrateur dans **Clients › Encaissements** ([Les écarts de règlement](doc:receipts/differences)).
- **Le préparateur peut approuver ses factures fournisseurs (un seul comptable)** : désactivé par défaut, la séparation des tâches reste la règle ; à cocher pour une entité où une seule personne tient la comptabilité. Les seuils d'approbation continuent de choisir qui approuve.
- **Approbation manager dès** et **Approbation associé dès** (TTC, dans la devise de l'entité ; 100 000 et 500 000 par défaut) : une facture fournisseur en dessous du premier seuil est comptabilisée dès sa saisie ; à partir de lui, elle attend un manager ; à partir du second, un associé. Le seuil de l'associé est au moins celui du manager. Les factures déjà saisies gardent leur approbateur.

Cliquez **Enregistrer**.

## Comptes de paramétrage

| Paramètre | Sert à | PCM (par défaut) | BUMEX SA |
|---|---|---|---|
| Virements de fonds | un virement entre deux devises y passe et le laisse à zéro | 580000 | 580001 |
| Commission de cession de devises | la perte d'une cession, si on la passe en commission | 637000 | 635102 |
| Écarts de règlement (perte) | un reste dû passé en perte | 638000 | 638001 |
| Écarts de règlement (produit) | un trop-perçu passé en produit | 748000 | 748000 |

Pour en changer : tapez le compte (imputable et actif) ; **Enregistrer** apparaît à côté.

## Voir aussi

- [Les virements internes](doc:bank/transfers)
- [Les écarts de règlement](doc:receipts/differences)
