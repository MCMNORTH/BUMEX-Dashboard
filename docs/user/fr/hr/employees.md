# Les fiches des collaborateurs

Chaque collaborateur de l'entité a sa **fiche** : identité, fonction, contrat, salaire et indemnités. La paie se calcule à partir de ces fiches.

**Qui :** le module RH. Créer et modifier une fiche : administrateur, associé, responsable administratif et financier ou manager.

## La liste

![Les collaborateurs](shot:hr-employees)

Ouvrez **Ressources humaines › Collaborateurs**. Chaque fiche donne le matricule, le nom, la fonction, le service, la catégorie, le contrat, la date d'entrée, le **brut mensuel** (salaire et indemnités), le **net estimé**, son occupation dans le **planning** et son compte Vanguard. **Inclure les sorties** montre aussi les anciens ; **Exporter (Excel)** télécharge la liste (salaires compris).

## Créer ou modifier une fiche

1. **Nouveau collaborateur**, ou cliquez une fiche.

   ![La fiche d'un collaborateur et son bulletin estimé](shot:hr-employee-sheet)
2. **Prénom**, **Nom**, **Fonction**, **Service · département**, **Catégorie** (Associé, Manager, Senior, Assistant, Stagiaire, Support), **Contrat** (CDI, CDD, Stage, Prestataire, Associé), **Date d'entrée**.
3. **E-mail** (il relie la fiche à la personne de l'onglet *Personnes*) et **Téléphone**.
4. **Salaire brut mensuel** et **Indemnités et primes mensuelles**.
5. **Créer la fiche** ou **Enregistrer**.

Le matricule est donné automatiquement, après le plus élevé (`P001`, `P002`… ; le numéro d'une fiche supprimée n'est pas redonné). La carte **Bulletin estimé** à droite montre, selon les [règles de paie](doc:hr/rules), le brut, les retenues CNSS, CNAM et ITS, le net à payer et le coût employeur.

Pour une fiche existante : la **date de sortie** et le **statut** (*Actif* ou *Sorti des effectifs*), les **affectations** (faites dans Missions › Planning) et les **bulletins comptabilisés** des douze derniers mois.

> [!warn] Attention
> - Une date de sortie à venir laisse la personne *Active* jusque-là : elle est payée jusqu'à ce mois. Une date de sortie passée ou du jour fait passer la fiche à *Sorti des effectifs* ; retirer la date la fait revenir.
> - Une fiche présente dans une paie ne se supprime pas : passez-la à *Sorti des effectifs*.

## Voir aussi

- [La paie du mois](doc:hr/payroll)
- [Les personnes de l'entité](doc:hr/people)
