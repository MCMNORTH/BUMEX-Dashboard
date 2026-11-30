# Créer des tickets

Un ticket est une tâche d'une mission : il a un responsable (l'assigné), un demandeur qui le valide (le rapporteur), une priorité, une échéance et une estimation en heures. Les tickets se créent dans la salle **Tâches**, l'un après l'autre sans quitter le formulaire.

**Qui :** l'administrateur, les associés, le responsable administratif et financier et les managers (un manager sur les missions qu'il dirige ou dont il fait partie).

![Le formulaire Créer des tickets](shot:tasks-create)

## Créer

1. Ouvrez **Tâches** et cliquez **Créer**, en haut à droite.
2. Remplissez le formulaire **(1)** :
   - **Mission** : les missions en cours de l'entité ;
   - **Résumé** : le titre du ticket ;
   - **Assigné** : qui le fait (la charge de chacun s'affiche à côté de son nom) ;
   - **Rapporteur · valide le ticket** : vous par défaut ; seul le rapporteur passe le ticket à l'étape terminée ;
   - **Échéance** (dans une semaine par défaut), **Priorité** (*Moyenne*) et **Type** (*Tâche*, *Anomalie*, *Évolution*, *Support*, *Demande client*, *Interne*) ;
   - **Estimation** : 1 h à 40 h d'un clic, ou un autre nombre d'heures ;
   - **Étape** : l'étape de départ (celle par défaut du tableau) ;
   - **Description**, mise en forme avec la barre (gras, listes, cases à cocher, liens).
3. **Entrée** dans le résumé, ou **Créer** : le ticket est créé (*Ticket créé · ADV-15*), le formulaire se vide en gardant la mission, prêt pour le suivant. Les tickets créés s'affichent sous le formulaire.
4. **Créer et ouvrir** crée le ticket et ouvre sa page. **Échap · Fermer** ferme le formulaire.

L'assigné est prévenu (notification et e-mail) ; l'équipe de la mission voit le nouveau ticket.

## Depuis une colonne du tableau

Quand le tableau est limité à une mission, **+ Créer** au pied d'une colonne ouvre un champ *Que faut-il faire ?* : **Entrée** crée le ticket dans cette colonne, sans assigné, priorité moyenne, avec vous pour rapporteur. Si la colonne demande une estimation, elle est demandée aussi (4 h par défaut).

## Depuis un e-mail

Un e-mail transféré à votre boîte reliée devient un ticket sur une de vos missions (voir [Commentaires, mentions et historique](doc:tasks/comments)).

> [!warn] Attention
> - Un ticket se rattache toujours à une mission : sans mission en cours dans l'entité, créez-en une d'abord dans la salle Missions.
> - Un ticket ne se crée pas directement à l'étape terminée.

## Voir aussi

- [Le tableau](doc:tasks/board)
- [La page d'un ticket](doc:tasks/ticket)
