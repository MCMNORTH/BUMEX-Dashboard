# Comptes bancaires et caisses

L'onglet **Comptes** de la Trésorerie liste les comptes bancaires et les caisses de l'entité, avec leur solde dans les livres, leur solde de relevé et ce qui reste à rapprocher. Chaque compte a son compte comptable (classe 5) et son journal : toutes ses opérations y sont passées.

**Qui :** le module Trésorerie. Créer, modifier, mettre en favori et désactiver : administrateur, associé, responsable administratif et financier, comptable ou manager.

## La liste

![Les comptes de l'entité : le favori (1), les soldes (2), le rapprochement (3), Nouveau compte bancaire (4)](shot:bank-accounts)

- **★ (1)** : un compte favori est proposé en premier partout et sert de banque par défaut sur les nouvelles factures (dans sa devise). Cliquez l'étoile pour l'ajouter ou la retirer.
- **Solde comptable (2)** : le solde des écritures passées. Pour un compte en devise, il est converti au taux du jour ; sans taux, **Saisir le taux** ouvre Paramètres › Taux de change. **Solde relevé** : la somme des lignes de relevé importées.
- **Rapprochement (3)** : *N ligne(s) à traiter*, *À jour*, ou *comptage* pour une caisse.
- **Modifier**, **Désactiver** / **Réactiver** sur chaque ligne ; **Afficher les comptes désactivés** les montre aussi.
- En pied : le total en monnaie de l'entité et le **seuil du coffre** (au-dessus ou en dessous).

## Créer un compte

1. Cliquez **Nouveau compte bancaire (4)**.

   ![Le formulaire d'un compte](shot:bank-account-form)
2. Renseignez l'**Intitulé du compte**. Pour une caisse, cochez **Caisse (espèces, sans relevé)** : les champs bancaires disparaissent.
3. Pour une banque : **Nom de la banque**, **Numéro de compte**, **RIB**, **IBAN**, **BIC / SWIFT**, **Titulaire du compte**, **Adresse de la banque** (ils s'impriment sur les factures).
4. **Devise** (MRU, USD, EUR, MAD), **Journal des opérations** (banque ou caisse) et **Compte comptable** (classe 5, propre à ce compte).
5. Cochez **Imprimer les coordonnées sur les factures** et, si besoin, **★ Favori**.
6. Cliquez **Créer le compte**. Rien n'est passé dans les livres.

Une fois des opérations passées, la devise et le compte comptable ne changent plus ; le reste se modifie.

> [!tip] Bon à savoir
> - Un compte ne se supprime pas : désactivez-le. Il ne reçoit alors plus aucune opération. C'est refusé tant qu'il a des lignes à rapprocher ou un emprunt actif.
> - Chaque facture imprime **un** compte : celui choisi sur la facture, sinon le favori dans sa devise.
> - Le **seuil du coffre** est propre à chaque entité : **Modifier…**, à côté de lui en pied de liste, le change (associé, responsable administratif et financier ou administrateur). En dessous du seuil, l'alerte est orange ; en dessous de 70 %, rouge, ici, dans la prévision et sur le voyant **T** de l'entité ([Alertes et chiffres de l'entité](doc:start/alerts)).

## Voir aussi

- [Importer un relevé](doc:bank/import)
- [Les virements internes](doc:bank/transfers)
