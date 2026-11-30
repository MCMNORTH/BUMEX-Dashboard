# Le tableau

Le **tableau** range les tickets de l'entité en colonnes, une par étape (À faire, En cours, En revue, Terminé…). Faire avancer un ticket, c'est déplacer sa carte.

**Qui :** tout le monde voit le tableau des missions auxquelles il a accès. Déplacer une carte : son rapporteur, son assigné, le manager de la mission ou l'administrateur. Seul le rapporteur la passe à l'étape terminée.

![Le tableau : une colonne (1), une carte (2), les statuts et règles (3)](shot:tasks-board)

## Lire le tableau

- L'en-tête d'une colonne **(1)** donne son nom, son nombre de cartes et les heures restantes ; la flèche la replie.
- Une carte **(2)** montre le titre, la mission, les étiquettes, la clé (ADV-12) et son type, l'estimation ou le temps restant, l'échéance (en rouge si dépassée), la priorité et l'assigné. L'horloge **Enregistrer du temps** ouvre la [saisie rapide](doc:time/log).
- La colonne terminée montre ses trente dernières cartes.
- **Statuts et règles (3)** ouvre les [étapes et règles du tableau](doc:tasks/workflow), pour qui peut les changer.

Un clic sur une carte ouvre [sa page](doc:tasks/ticket) ; Entrée aussi, quand elle a le focus. Un glisser sur le fond du tableau le fait défiler.

## Déplacer une carte

1. Glissez la carte vers une autre colonne.
2. Pendant le glisser, une colonne refusée est grisée et dit pourquoi : *étape par étape*, *pas de retour*, *pas de réouverture*, *le rapporteur valide*, *non prévu*. Une colonne permise peut annoncer *motif demandé* ou *estimation demandée*.
3. Lâchez : la carte change de colonne aussitôt ; si le serveur refuse, elle revient et le message dit pourquoi.

L'assigné et le rapporteur sont prévenus du changement ; l'historique du ticket le garde.

### Un motif demandé

Revenir à une étape précédente, ou rouvrir un ticket terminé, peut demander un **motif** (selon les règles du tableau). Un champ s'ouvre : tapez le motif, puis **Déplacer vers…** (ou Entrée). Le motif est gardé dans l'historique.

![Le motif demandé pour revenir à « À faire »](shot:tasks-reason)

### Une estimation demandée

Une étape peut exiger que le ticket soit estimé (par exemple *En revue*). Pour un ticket sans estimation, Vanguard la demande : choisissez 1, 2, 4 ou 8 h ou tapez un nombre (4, 2,5, 1h30), puis **Estimer et déplacer vers…**. L'estimation est enregistrée sur le ticket.

![L'estimation demandée pour entrer en revue](shot:tasks-estimate)

## Sur un écran tactile

Les cartes ne se glissent pas : chaque carte a un sélecteur d'étape. Les étapes refusées y sont grisées avec la raison ; le motif ou l'estimation sont demandés sur place. Sur téléphone, le tableau montre une colonne à la fois, les étapes en pastilles au-dessus.

> [!tip] Bon à savoir
> - Sans mission choisie, le tableau montre toutes les missions de l'entité, chaque carte avec sa mission. Limité à une mission, chaque colonne a **+ Créer** ([Créer des tickets](doc:tasks/create)).
> - **Grouper** range les cartes en couloirs par assigné, priorité ou mission.

## Voir aussi

- [La liste et les filtres](doc:tasks/list)
- [Étapes et règles du tableau](doc:tasks/workflow)
