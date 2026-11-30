# La page d'un ticket

La page d'un ticket réunit tout ce qui le concerne : son titre et sa description, ses sous-tâches, ses tickets liés et ses pièces jointes, son étape, ses détails et son activité.

**Qui :** tout le monde lit les tickets de ses missions. Modifier : l'administrateur, le manager de la mission, ou l'assigné ; un actionnaire ne voit qu'une synthèse.

![La page d'un ticket : le titre (1), Ajouter (2), l'étape (3) et les détails (4)](shot:tasks-ticket)

## En haut

- Le fil : l'entité, la mission (un lien vers elle) et la clé du ticket.
- **Ajouter (2)** : une **Sous-tâche**, un **Lien vers un ticket** ou une **Pièce jointe**.
- **•••** : **Copier la clé**, **Copier le lien** (l'adresse qui rouvre ce ticket), **Ouvrir la mission**, **Supprimer le ticket**.

## Le titre et la description

- Cliquez le **titre (1)** pour le modifier ; Entrée enregistre, Échap annule.
- Cliquez la **description** (ou *Ajouter une description…*) : la barre met en gras, en italique, en titre, en listes à puces, numérotées ou à cocher, et insère un lien. **Ctrl/⌘ Entrée** ou **Enregistrer** l'enregistre ; **Échap** annule.

## Sous-tâches, tickets associés, pièces jointes

![Les sous-tâches et les tickets associés](shot:tasks-subtasks)

- **Sous-tâches** : la barre et *N / M terminées* suivent l'avancement. Cochez une sous-tâche faite ; cliquez son titre pour le changer ; choisissez son **responsable** et son **échéance** ; **Monter**, **Descendre**, **Supprimer**. Le champ du bas en ajoute une. Le responsable d'une sous-tâche peut la cocher même sans pouvoir modifier le ticket.
- **Tickets associés** : groupés par relation (*concerne*, *bloque*, *est bloqué par*, *duplique*, *a pour action*…). Pour en ajouter un : **Ajouter › Lien vers un ticket**, choisissez la relation, tapez une clé (ADV-3) ou un titre, puis choisissez le ticket. **×** retire le lien.
- **Pièces jointes** : **+** ajoute un fichier, ou glissez-en un ou plusieurs sur la section (PDF, Office, texte, CSV, images, e-mails, ZIP ; 10 Mo au plus) ; *Tout*, *Images*, *Documents* filtrent ; **×** supprime. Joindre et retirer : l'administrateur, les managers de la mission, l'assigné et le rapporteur du ticket.

## L'étape (3)

Le sélecteur **État** déplace le ticket, avec les règles du tableau : étapes grisées et leur raison, motif ou estimation demandés ([Le tableau](doc:tasks/board)). Le rapporteur a en plus **Valider → Terminé**. Un bandeau dit ce qu'il reste à faire : l'assigner, le valider, documenter un blocage, convenir d'une nouvelle date, l'estimer…

## Les détails (4)

Chaque champ s'enregistre dès qu'il change :

- **Assigné** (**M'assigner** pour le prendre) et sa charge ; **Rapporteur** ; **Priorité** ; **Type** ; **Échéance**.
- **Estimation** : cliquez pour la saisir (1, 2, 4, 8, 16 h ou un nombre) ; **Temps passé** : les heures saisies sur le ticket, ce qu'il reste, et **Enregistrer du temps**.
- **Étiquettes** : tapez puis Entrée (dix au plus) ; **×** en retire une.
- **Mission** : un manager peut déplacer le ticket vers une autre mission ; il repart à l'étape par défaut du tableau.
- **Client** et **GitHub** (le lien d'un incident, à ajouter ou modifier).

Chaque changement est écrit dans l'[activité](doc:tasks/comments) du ticket ; l'assigné et le rapporteur sont prévenus d'une réassignation ou d'un changement d'étape.

> [!tip] Bon à savoir
> - La page se relit seule chaque minute tant qu'elle est ouverte.
> - Sur un écran étroit, l'étape passe sous le titre et les détails se replient sous **Détails**.
> - **Échap**, hors d'un champ, ferme le ticket et revient au tableau ou à la liste (comme **←**).

## Voir aussi

- [Commentaires, mentions et historique](doc:tasks/comments)
- [Saisir son temps](doc:time/log)
