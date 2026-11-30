# Étapes et règles du tableau

Chaque entité a **un tableau** : ses étapes (les colonnes) et les règles des déplacements. Toutes les missions de l'entité le suivent : une étape ajoutée apparaît sur chacune.

**Qui :** l'administrateur, les associés, le responsable administratif et financier, et les managers dont c'est l'entité. Les autres voient le tableau en lecture seule.

![Les statuts et règles : partir d'un modèle (1), les étapes (2), les déplacements (3)](shot:tasks-rules)

Ouvrez **Tâches › Statuts et règles** (ou le bouton du même nom au-dessus du tableau).

## Partir d'un modèle (1)

**Partir de** applique un modèle : *Standard* (À faire, En cours, En revue, Terminé), *Développement* ou *Audit* (Planification, Terrain, Revue, Rapport, Terminé). **ou copier le tableau de** reprend celui d'une autre entité. Rien n'est enregistré avant **Enregistrer le tableau**.

## Les étapes (2)

Pour chaque étape :

- **Étape** : son nom (40 caractères, unique) ;
- **Compte comme** : ce qu'elle représente pour les chiffres (*En attente*, *À faire*, *En cours*, *En revue*, *Bloqué*) ;
- **Terminée** : l'étape où le ticket est fini (seul le rapporteur l'y passe) ;
- **Par défaut** : l'étape des nouveaux tickets (une seule ; elle ne peut pas forcer l'estimation) ;
- **Forcer l'estimation** : un ticket sans estimation ne peut y entrer sans en donner une ;
- **Cartes** : le nombre de tickets qui y sont.

**Monter** et **Descendre** changent l'ordre ; **Ajouter une étape** en crée une (douze étapes actives au plus). Une étape ne se supprime pas : **Archiver** la retire du tableau, une fois ses cartes déplacées ; **Restaurer** la rappelle.

## Les déplacements (3)

- **Autoriser le retour en arrière** : vers une étape précédente.
- **Autoriser le saut d'étapes** : sans passer par chaque étape.
- **Autoriser la réouverture des cartes terminées**.
- **Exiger une raison pour un retour ou une réouverture** : le motif est demandé et gardé dans l'historique.
- **Transitions personnalisées** : une grille *De ↓ · vers →* coche chaque passage permis (↩ un retour, ⟲ une réouverture) ; Vanguard prévient si une étape ne peut plus être quittée ou atteinte.

**Essayer un déplacement** vérifie un passage avant d'enregistrer : *Permis* (avec le motif ou l'estimation qui seront demandés), ou la raison du refus.

## Enregistrer

**Enregistrer le tableau** l'applique à toutes les missions de l'entité ; aucune carte ne change d'étape. **Annuler les changements** revient à la version enregistrée. Si quelqu'un a enregistré entre-temps, rechargez la page.

> [!tip] Bon à savoir
> Le passage à une étape terminée reste réservé au rapporteur du ticket, quelles que soient les règles.

## Voir aussi

- [Le tableau](doc:tasks/board)
- [Créer des tickets](doc:tasks/create)
