# Les règles de paie

L'onglet **Règles de paie** règle, pour chaque société, le régime de paie, les taux de cotisation et le barème de l'impôt sur les salaires.

**Qui :** administrateur, associé, responsable administratif et financier ou manager, avec le module RH.

![Les règles de paie](shot:hr-rules)

## Le régime

**Régime applicable à la société** : *Régime normal · impôts et cotisations*, ou *Régime GTA · exonérations* (qui coche les trois exonérations). Les cases **Exonération CNSS**, **Exonération CNAM** et **Exonération ITS** se règlent aussi une à une. Chaque société garde son propre paramétrage.

## Taux et barème

- Les libellés de l'organisme social, de l'assurance maladie et de l'impôt sur salaires.
- Les taux **salarié** et **employeur** de la CNSS et de la CNAM, en %.
- Le **plafond mensuel CNSS** (0 = aucun) et l'**abattement mensuel ITS**.
- Le **barème progressif mensuel** de l'ITS : chaque tranche jusqu'à un plafond, avec son taux ; la dernière reste ouverte. **+ tranche** en ajoute une.

Cliquez **Enregistrer les règles**.

## Comment la paie est calculée

| Élément | Calcul |
|---|---|
| Brut | salaire + indemnités |
| CNSS (salarié et employeur) | sur le brut, dans la limite du plafond |
| CNAM | sur tout le brut |
| Base imposable | brut − CNSS salarié − CNAM salarié − abattement |
| ITS | barème progressif mensuel sur la base imposable |
| Net à payer | brut − retenues salariales − ITS |

La carte de droite indique les comptes de l'écriture de paie (ils se règlent dans le plan comptable).

> [!warn] Attention
> Les taux et barèmes proposés par défaut sont à vérifier avec la réglementation en vigueur. Une paie déjà comptabilisée n'est jamais recalculée.

## Voir aussi

- [La paie du mois](doc:hr/payroll)
