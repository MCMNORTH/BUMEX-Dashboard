# Les fiches clients

La fiche d'un client porte ce qui sert à le facturer : son code, son compte auxiliaire, son régime de TVA, sa retenue par défaut, sa devise et son délai de paiement. Chaque fiche a son compte auxiliaire, sous le compte collectif des clients.

**Qui :** le module Clients.

## La liste

![Les fiches clients (1) et le formulaire (2)](shot:sales-customers)

Ouvrez **Clients › Fiches**. Chaque ligne donne le **code auxiliaire (1)**, le nom (avec *groupe* pour une société du groupe), le compte collectif, le régime de TVA, la retenue, la devise, le délai, le **solde auxiliaire** et le montant **en retard**.

## Créer un client

Dans le formulaire **Nouveau compte client (2)** (le client dans la comptabilité de l'entité : ses factures et son compte auxiliaire) :

1. **Nom** (obligatoire).
2. **Code auxiliaire** : vide, il est donné automatiquement (`C001`, `C002`…) ; sinon 2 à 12 lettres, chiffres ou `. _ -`, unique.
3. **Compte collectif** : celui du paramétrage, ou un autre.
4. **Régime TVA** : Standard, GTA · sous-traitant enregistré, Exonéré, Non-résident · export, Organisme public.
5. **WHT par défaut sur ses factures** : *7 %* si ce client retient la retenue à la source, sinon *Non applicable*.
6. **Devise**, **Délai (jours)** (30 si vide), **NIF**, **E-mail**, **Adresse** (imprimée sur les factures).
7. Cliquez **Créer** : la fiche et son compte auxiliaire sont créés.

## Modifier un client

Cliquez **Modifier** sur sa ligne : la fiche s'ouvre à droite avec son compte auxiliaire et son solde. Changer le code ou le nom renomme le compte. Dessous, **Encaissements non lettrés** liste ses encaissements qui restent à lettrer.

![La fiche d'un client en modification](shot:sales-customer-edit)

## Les relations

Sous la liste, la carte **Relations** montre les clients du groupe (ceux des missions). **Ouvrir un compte client** crée la fiche comptable d'une relation qui n'en a pas encore dans cette entité.

## Désactiver un client

Sur la fiche, **Désactiver** retire le client des nouvelles factures (après confirmation). Ses factures, ses encaissements et son compte auxiliaire restent ; il peut encore régler et être relancé. **Réactiver** le remet. La liste filtre *Tous*, *Actifs* et *Inactifs* ; un client désactivé y porte *inactif*.

> [!tip] Bon à savoir
> - Un client qui a des factures ou des missions ne se supprime pas : désactivez-le.
> - La retenue et le régime de la fiche sont repris sur chaque nouvelle facture, et restent modifiables facture par facture.

## Voir aussi

- [Créer une facture](doc:sales/new)
