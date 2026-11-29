# Rapprocher le relevé

Le **rapprochement** explique chaque ligne du relevé par une écriture. Vanguard propose une explication pour chaque ligne ; un clic l'ouvre, Vanguard montre l'écriture qu'il passera, vous confirmez.

**Qui :** le module Trésorerie. Comptabiliser demande un rôle qui comptabilise (administrateur, associé, responsable administratif et financier, manager, comptable) ; encaisser une facture demande aussi le module Clients.

## L'écran

![Le rapprochement : les vues (1), les propositions (2), Comptabiliser par les règles (3)](shot:bank-recon)

1. Ouvrez **Trésorerie › Rapprochement** et choisissez le compte.
2. **Les vues (1)** : *À traiter*, *En attente* (le [compte d'attente](doc:bank/suspense)) et *Rapprochées*.
3. Chaque ligne a sa **Proposition (2)** et ses boutons d'action. Les montants négatifs (sorties) sont en rouge.

## Les propositions

Vanguard cherche, dans cet ordre :

| Proposition | Bouton | Ce qui se passe |
|---|---|---|
| **Encaissement EN… · client** : un encaissement déjà saisi, même montant, à 7 jours près | **Rapprocher** | la ligne est reliée à l'encaissement ; rien n'est passé de plus |
| **Règlement RF… · fournisseur** ou **Échéance N · emprunt** : un règlement fournisseur ou une échéance d'emprunt déjà comptabilisés, même montant, à 7 jours près | **Rapprocher** | la ligne est reliée à leur écriture ; rien n'est passé de plus |
| **Encaisser IN… · client** : le numéro d'une facture ouverte figure dans le libellé | **Encaisser et rapprocher** | l'encaissement est créé et lettré sur la facture, la ligne rapprochée |
| Une [règle](doc:bank/rules) créée par l'équipe | **Comptabiliser** | la ligne est passée sur le compte de la règle |
| **Encaisser IN… · client · même montant** : une facture ouverte du même montant, du client que nomme le libellé (ou du seul client qui en a une) | **Encaisser et rapprocher** | comme ci-dessus |
| **Même montant : N propositions · à choisir** : plusieurs clients ont une facture de ce montant et le libellé n'en nomme aucun | choisissez la facture dans la liste, puis **Encaisser et rapprocher** | comme ci-dessus |
| Une règle fournie avec le plan (frais, agios, intérêts, virement interne) | **Comptabiliser**, ou **Virement vers / depuis…** | la ligne est passée sur le compte paramétré, ou le [virement](doc:bank/transfers) est passé |
| **Aucune correspondance** | **Affecter…** | voir [Affecter une ligne à des comptes](doc:bank/assign) |

Chaque ligne garde aussi **Affecter…**, **Mettre en attente** et **Supprimer**.

**Comptabiliser par les règles (3)** passe d'un coup toutes les lignes du compte expliquées par une règle (pas les virements, ni les encaissements). Une ligne refusée (période verrouillée…) reste à affecter.

## Confirmer

Chaque bouton qui comptabilise (**Rapprocher**, **Encaisser et rapprocher**, **Comptabiliser**, **Virement vers / depuis…**, **Mettre en attente**, **Comptabiliser par les règles**) ouvre d'abord une fenêtre : la ligne du relevé, puis l'écriture que Vanguard passera (date, journal, comptes au débit et au crédit, montants). **Comptabiliser par les règles** annonce le nombre de lignes, leur total (sorties, entrées) et chacune avec son compte. Confirmez, ou annulez : rien n'est passé.

![La confirmation d'une écriture](shot:bank-confirm)

> [!warn] Attention
> - Un règlement fournisseur ou une échéance d'emprunt déjà comptabilisés attendent leur ligne : rapprochez-les. Affecter la ligne au fournisseur ou à l'emprunt est alors refusé, pour ne pas passer l'opération deux fois.
> - La proposition « même montant » ne prend une facture que si le client est nommé dans le libellé ou la référence (son nom, son code ou un mot distinctif de son nom), ou s'il est le seul à avoir une facture de ce montant.

## Les lignes rapprochées

La vue **Rapprochées** montre les 150 dernières lignes traitées : *rapprochée* (reliée à un encaissement ou un règlement) ou *comptabilisée* (passée par Vanguard), avec la référence de l'écriture et **Dérapprocher…** ([Dérapprocher, supprimer une ligne](doc:bank/undo)).

![Les lignes rapprochées](shot:bank-recon-done)

## Voir aussi

- [Affecter une ligne à des comptes](doc:bank/assign)
- [Les règles de libellé](doc:bank/rules)
- [Enregistrer un encaissement](doc:receipts/record)
