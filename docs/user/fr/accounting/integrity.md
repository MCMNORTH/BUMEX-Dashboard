# L'intégrité des journaux

Chaque écriture comptabilisée est **scellée** : une empreinte (SHA-256) calculée sur son contenu et sur l'empreinte de l'écriture précédente du même journal. Les écritures forment ainsi une chaîne ; une modification faite hors de Vanguard la rompt et se voit.

**Qui :** le module Comptabilité.

## Vérifier

![L'intégrité des journaux](shot:acc-integrity)

Ouvrez **Comptabilité › Intégrité**. Pour chaque journal : les **écritures scellées**, celles **vérifiées**, l'**état** — *Chaîne intacte* en vert, ou *Chaîne rompue* en rouge — et le début de la dernière empreinte.

Le serveur vérifie les chaînes à chaque chargement et à chaque enregistrement. L'état de chaque écriture se voit aussi dans **Journaux** (colonne *Intégrité*).

## Une chaîne rompue

*Chaîne rompue* veut dire qu'une écriture comptabilisée (ou le numéro d'un de ses comptes) a été modifiée directement dans la base de données, ou qu'une écriture a été supprimée ou déplacée. Vanguard ne le fait jamais.

> [!warn] Attention
> Une chaîne rompue ne se répare pas dans Vanguard : prévenez l'administrateur, qui recherchera la modification.

## Voir aussi

- [Les journaux et l'extourne](doc:accounting/journals)
