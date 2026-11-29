# Dérapprocher, supprimer une ligne

Une ligne rapprochée par erreur se **dérapproche** : ses écritures sont extournées et elle redevient à traiter. Une ligne importée par erreur se **supprime**.

**Qui :** dérapprocher, un rôle qui comptabilise. Supprimer une ligne : l'administrateur ou un associé directement ; le responsable administratif et financier, un manager ou un comptable en font la demande.

## Dérapprocher

1. Dans **Trésorerie › Rapprochement**, vue **Rapprochées** (ou **En attente**), cliquez **Dérapprocher…** sur la ligne.
2. Indiquez le **Motif** (4 caractères au moins), puis **Dérapprocher**.

   ![Dérapprocher une ligne](shot:bank-unmatch)

| La ligne était | Ce qui se passe |
|---|---|
| reliée à un encaissement client (ou à un règlement fournisseur) | seul le lien est retiré : l'encaissement reste comptabilisé |
| comptabilisée par Vanguard (affectation, règle, attente, virement) | ses écritures sont extournées, à leur date si la période est ouverte, sinon à la date du jour ; pour un virement, la ligne d'en face est dérapprochée aussi |

La ligne revient dans **À traiter**.

## Supprimer une ligne importée par erreur

1. Dans la vue **À traiter**, cliquez **Supprimer** sur la ligne.
2. Indiquez le motif, puis **Supprimer définitivement** (ou **Demander la suppression**).

   ![Supprimer une ligne de relevé](shot:bank-delete-line)

Seule une ligne encore à traiter, non reliée à un encaissement, se supprime ; le solde relevé du compte baisse d'autant. Voir [Supprimer, et les demandes de suppression](doc:start/deleting).

> [!warn] Attention
> Dérapprocher n'annule pas un encaissement, un règlement fournisseur ni une échéance d'emprunt : ils restent, sans leur ligne. Pour corriger un encaissement, délettrez-le dans Clients ([Lettrer plus tard, délettrer](doc:receipts/lettering)).

## Voir aussi

- [Rapprocher le relevé](doc:bank/reconcile)
