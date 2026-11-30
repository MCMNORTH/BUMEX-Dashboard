# Journaux et comptes des tiers

L'onglet **Journaux · tiers** règle les journaux de l'entité et la façon dont les comptes auxiliaires des clients et des fournisseurs sont créés.

**Qui :** associé, responsable administratif et financier, administrateur, comptable ou manager.

![Les journaux (1) et les comptes des tiers (2)](shot:acc-setup)

## Les journaux (1)

La carte **Journaux comptables** liste chaque journal : code, intitulé, type, nombre d'écritures et usage (comptes bancaires, emprunts).

1. **Nouveau journal**, ou **Modifier** sur une ligne.
2. **Code** (1 à 6 lettres ou chiffres, unique), **Intitulé**, **Type** : Ventes, Achats, Banque, Caisse, Opérations diverses, Immobilisations, Clôture.
3. **Créer** ou **Enregistrer**.

Un journal qui porte des écritures comptabilisées garde son type (code et intitulé restent modifiables). **Supprimer** n'apparaît que sur un journal sans écriture, sans brouillon, sans compte bancaire ni emprunt.

> [!note]
> Le dernier journal d'**Opérations diverses** de l'entité ne se supprime pas et garde son type : la saisie, la réévaluation des devises et les écarts de change en ont besoin.

## Les comptes auxiliaires des tiers (2)

1. **Préfixe clients** et **Préfixe fournisseurs** (0 à 4 lettres ou chiffres ; C et F par défaut) et **Chiffres** (2 à 6 ; 3 par défaut).
2. **Collectif clients** et **Collectif fournisseurs** : le compte sous lequel leurs comptes auxiliaires sont créés (par défaut, celui du paramétrage).
3. *Prochains codes* montre les codes qui seront donnés ; cliquez **Enregistrer les règles**.

Les changements valent pour les nouveaux clients et fournisseurs : les comptes existants ne sont ni renumérotés ni déplacés.

## Voir aussi

- [Règles de gestion et comptes de paramétrage](doc:accounting/rules)
- [Le plan comptable](doc:accounting/chart)
- [Les fiches clients](doc:sales/customers)
