# La page d'une mission

La page d'une mission réunit son avancement, ses tickets, ses jalons, ses détails, son équipe, ses notes, ses commentaires et son historique.

**Qui :** tout le monde lit les missions de l'entité. **Modifier** : les associés, le RAF, l'administrateur, et le manager qui en est responsable ; l'équipe : l'administrateur et le manager de la mission.

![La page d'une mission : les actions (1), les onglets (2), les tickets (3) et les détails (4)](shot:missions-page)

## En haut

Le fil *← Missions / M-001* revient à la liste. **Tableau** ouvre les tickets de la mission ; **Modifier** ouvre le formulaire de la mission ; **Supprimer** (une mission sans facture, sans écriture, sans temps saisi et sans archive). Sous le titre : le statut, la santé (*Saine*, *À surveiller*, *À risque*, *En retard*), la priorité, le type et le client.

## Vue d'ensemble

- Les chiffres : avancement, tickets terminés, échéance, heures saisies sur le budget et l'estimé.
- **Description**.
- **Tickets (3)** : *Ouverts*, *En retard*, *Terminés*, *Tous* ; la barre des étapes ; un clic ouvre le ticket ; **Voir les N sur le tableau →**.
- **Jalons** : ceux de la mission ; **Gérer les jalons** ouvre l'[onglet Jalons](doc:missions/milestones).
- **Détails (4)** : client, responsable, type, priorité, début, échéance, facturation, honoraires (et ce qui est facturé), le tableau de l'entité, l'équipe.
- **Alertes** : ce qui demande attention, ou *Aucune alerte : la mission est dans les temps.*

## Équipe

**Ajouter quelqu'un à l'équipe…** puis **Ajouter** : la personne est prévenue et peut saisir son temps sur la mission. **Retirer** l'enlève de l'équipe. Un clic sur un nom ouvre sa page.

## Notes, commentaires, historique

Les **Notes** et les **Commentaires** se tiennent comme sur la page d'un client ([Notes internes et commentaires](doc:clients/notes)). L'**Historique** garde chaque changement : création, statut (*Planifiée*, *En cours*…), responsable (*Responsable : A → B*), client, type, échéance, équipe, tickets.

## Annuler, réactiver

Une mission passée à *Annulée* quitte le planning et la facturation ; elle reste sous **Annulées** dans la liste. Sa page le dit et propose **Réactiver**, qui la remet *En cours*.

> [!warn] Attention
> Une mission facturée, comptabilisée, avec du temps saisi ou des archives ne se supprime pas : annulez-la plutôt (elle restera sous *Annulées*).

## Voir aussi

- [La liste des missions et créer une mission](doc:missions/list)
- [Le tableau](doc:tasks/board)
