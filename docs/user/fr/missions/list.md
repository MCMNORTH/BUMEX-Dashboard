# La liste des missions et créer une mission

La salle **Missions** liste les missions de l'entité, en cartes ou en liste, avec leur avancement, leur échéance, leurs tickets et leurs heures. Une mission porte le travail d'un client (ou un projet interne) : son équipe, ses tickets, ses jalons, son temps et ses factures.

**Qui :** tout le monde voit les missions de l'entité. Créer une mission : les associés, le responsable administratif et financier, l'administrateur et les managers (un manager crée les missions dont il est le responsable).

![La liste des missions : les chiffres (1), les filtres (2) et les cartes (3)](shot:missions-list)

## Lire la liste

- **Les chiffres (1)** : *Missions en cours* (un clic remet les filtres à zéro), *Échéance dépassée* (un clic filtre), *Tickets en retard* (ouvre la liste des tickets en retard), et les heures saisies sur les heures budgétées.
- **Les filtres (2)** : la recherche (mission, client…), la portée *Ouvertes* (en cours, planifiées et en pause), *Terminées*, *Annulées* ou *Toutes* ; le **client**, le **responsable**, *Mes missions* ; **Effacer les filtres**. En cartes, **Trier** par échéance, nom ou avancement ; **Cartes** ou **Liste** est gardé par le navigateur.
- **Les cartes (3)**, rangées par statut (*En cours*, *Planifiée*, *En pause*, *Terminée*, *Annulée*) : le code (M-004), la priorité, *échéance dépassée* ou *budget dépassé*, le client ou *Sans client (interne)*, l'avancement, l'échéance (*dans 12 j*, *3 j de retard*), les tickets terminés et en retard, les heures, l'équipe et le responsable. L'icône **Ouvrir le tableau** ouvre ses tickets.

Un clic (ou Entrée) ouvre [la page de la mission](doc:missions/page). En liste, les en-têtes *Mission*, *Avancement* et *Échéance* trient.

## Créer une mission

1. Cliquez **Nouvelle mission**.

   ![La fenêtre Nouvelle mission](shot:missions-new)
2. **Nom de la mission**, **Type** (*Mission client*, *Partenariat institutionnel*, *Produit interne*, *Outil interne*) et **Client** (aucun pour un type interne).
3. **Responsable**, **Statut** (*En cours* par défaut), **Priorité** et, sans tickets, **Avancement (%)**.
4. **Dates et budget** : **Début**, **Échéance**, **Facturation** (*Forfait* ou *Temps passé*), **Honoraires** et **Budget d'heures**.
5. **Description** (obligatoire) : l'objet, le périmètre, les livrables.
6. **Équipe** : **+ Ajouter quelqu'un…**, les personnes de l'entité d'abord.
7. **Créer la mission** : elle reçoit son code (M-005) et sa page s'ouvre.

Le client reçoit au besoin son [compte client](doc:clients/relations) dans l'entité. Rien n'est passé dans les livres.

> [!warn] Attention
> - Un manager ne crée et ne modifie que les missions dont il est le responsable ; un associé, le RAF ou l'administrateur peut ensuite confier la mission à quelqu'un d'autre.
> - Un clic à côté de la fenêtre la ferme sans enregistrer.

## Voir aussi

- [La page d'une mission](doc:missions/page)
- [Le planning et les disponibilités](doc:missions/planning)
