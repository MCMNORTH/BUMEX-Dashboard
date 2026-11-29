# La paie du mois

L'onglet **Paie** calcule la paie d'un mois à partir des fiches des collaborateurs et des règles de paie, puis la comptabilise en une écriture.

**Qui :** le module RH ; comptabiliser, un rôle qui comptabilise (administrateur, associé, responsable administratif et financier, manager, comptable).

## Simuler et comptabiliser

![La paie d'un mois : le mois (1) et la comptabilisation (2)](shot:hr-payroll)

1. Ouvrez **Ressources humaines › Paie** et choisissez le **Mois (1)** (le mois passé par défaut).
2. Tant qu'elle n'est pas comptabilisée, la paie est une **simulation** : une ligne par collaborateur avec le brut, les retenues CNSS et CNAM, l'imposable, l'ITS, le net à payer, les charges employeur et le coût.
3. La carte **Montants dus** donne ce qui est dû aux collaborateurs, à la CNSS, à la CNAM et au Trésor, et le coût employeur.
4. Choisissez la **date de l'écriture** (fin de mois par défaut), puis **Comptabiliser la paie (2)**.

Une fois comptabilisée, la carte montre l'écriture et ses lignes.

![Une paie comptabilisée et son écriture](shot:hr-payroll-posted)

## Annuler un mois

Un mois comptabilisé avec une erreur (un salaire, un collaborateur oublié) : corrigez les fiches, puis **Annuler la paie** dans la carte, avec le motif. L'écriture est extournée à sa date et le mois redevient une simulation : comptabilisez-le à nouveau. Le mois reste annulable tant que sa période est ouverte ; l'onglet Journaux renvoie ici.

## Ce qui est passé dans les livres

Une écriture d'opérations diverses, *Paie 2026-10 · N collaborateur(s)* :

| Débit | Crédit |
|---|---|
| Salaires bruts, indemnités | Salaires nets à payer |
| CNSS et CNAM part employeur | CNSS à verser, CNAM à verser |
| | ITS retenu |

## Payer

Les salaires, la CNSS, la CNAM et l'ITS se paient depuis la Trésorerie : affectez la ligne de relevé au compte des salaires à payer (tiers *Salarié*) ou au compte de l'organisme ([Affecter une ligne à des comptes](doc:bank/assign)).

> [!warn] Attention
> - La paie se calcule avec les salaires et les règles **du jour** : comptabilisez chaque mois à son terme. Un collaborateur entré ou sorti en cours de mois est payé le mois entier ; celui qui a une date de sortie est payé jusqu'à ce mois.
> - Vérifiez la simulation avant de comptabiliser : un mois annulé laisse son écriture et son extourne dans les livres.
> - Vanguard ne produit pas de bulletin imprimable.

## Voir aussi

- [Effectifs et états de paie](doc:hr/statements)
- [Les règles de paie](doc:hr/rules)
