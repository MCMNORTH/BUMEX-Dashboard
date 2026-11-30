# Les relations clients

Un client existe à deux endroits. Sa **relation** (ses coordonnées, son responsable, sa phase commerciale) est commune au groupe ; son **compte client** (ses factures, son compte auxiliaire) est celui d'une entité. **Clients › Fiches** montre les deux : en haut les comptes clients de l'entité ([Les fiches clients](doc:sales/customers)), en bas les **Relations**.

**Qui :** le module Clients. Créer une relation : les administrateurs et les managers. La modifier ou l'archiver : un administrateur, ou le manager qui en est responsable.

![Les relations : la recherche (1), Sans compte ici (2), un client (3), Ouvrir un compte client (4)](shot:clients-relations)

## La liste des relations

- **Rechercher (1)** ; **Tous** ou **Sans compte ici (2)** : les clients qui n'ont pas encore de compte dans cette entité.
- Chaque client **(3)** : son statut (*Prospect*, *Actif*, *Inactif*, *Suspendu*, *Archivé*), sa ville et son pays, le nombre d'entités où il a un compte, son responsable, son contact et son **compte ici** (le code de son compte auxiliaire).
- **Fiche client** ouvre [sa page](doc:clients/page).

## Créer une relation client

1. **Nouvelle relation client**.

   ![Le formulaire d'une nouvelle relation client](shot:clients-new)
2. **Nom**, **Raison sociale**, **Type** (*Entreprise*, *Institution publique*, *ONG*, *Particulier*, *Autre*), **Statut** (*Prospect* par défaut).
3. Pour un prospect : **Phase commerciale** (*Premier contact*, *À qualifier*, *En négociation*, *Proposition envoyée*, *À signer*) et **Prochain suivi**.
4. **Responsable** (vous par défaut ; un manager se choisit lui-même), **Secteur**, **E-mail**, **Téléphone**, **Identifiant fiscal**, **Site web** (adresse complète), **Adresse**, **Ville**, **Pays**, **Notes**.
5. **Enregistrer** : *Relation client créée*. Aucun compte client n'est encore ouvert.

## Ouvrir un compte client dans l'entité

**Ouvrir un compte client (4)** crée son compte dans cette entité, avec son compte auxiliaire (régime standard, 30 jours, monnaie de l'entité, son e-mail et son identifiant fiscal) : il peut alors être facturé. Une mission enregistrée avec ce client l'ouvre aussi d'elle-même. Le nom, l'e-mail et l'identifiant fiscal suivent ensuite la fiche modifiée d'un côté ou de l'autre.

> [!warn] Attention
> Deux clients ne portent pas le même nom : Vanguard le refuse et propose d'ouvrir la fiche existante.

## Voir aussi

- [La page d'un client](doc:clients/page)
- [Les fiches clients](doc:sales/customers)
