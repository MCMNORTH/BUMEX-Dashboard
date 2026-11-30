# Les règles de libellé

Une **règle** dit à Vanguard où va une ligne de relevé d'après son libellé : « CERTIFICATION CHEQUE » en frais bancaires, « LOYER » en loyer… Une ligne reconnue est proposée sur le compte de la règle, et **Comptabiliser par les règles** les passe toutes d'un coup.

**Qui :** le module Trésorerie.

## L'onglet Règles

![Les règles de l'entité (1) et une nouvelle règle (2)](shot:bank-rules)

Ouvrez **Trésorerie › Règles**. La liste **(1)** montre pour chaque règle le texte reconnu, le compte, le tiers, le compte bancaire (*Tous* sans restriction) et le nombre de lignes à traiter qu'elle reconnaît. **Modifier** et **Supprimer** sur chaque ligne.

Dessous, **Règles fournies avec le plan** (en lecture seule) : *FRAIS · COMMISSION · TENUE DE COMPTE* en services bancaires, *AGIOS · INTERETS DEB* en intérêts, *INTERETS CRED · REMUNERATION DEPOT* en produits financiers, *VIR INTERNE · VIREMENT INTERNE* en virement interne. Une règle de l'équipe passe avant elles.

## Créer une règle

Dans la carte **Nouvelle règle (2)** :

1. **Le libellé contient** : le texte à reconnaître. Plusieurs formulations se séparent par `|` (`CERTIFICATION CHEQUE|CERTIF CHQ`). Majuscules et accents ne comptent pas ; 3 caractères au moins.
2. **Compte et tiers** : le compte, et si besoin un client, un fournisseur ou un salarié.
3. **Sur le compte bancaire** : *Tous les comptes*, ou un seul.
4. **Nom** (facultatif).
5. *Reconnaît N ligne(s) à traiter* confirme le texte ; cliquez **Créer la règle**.

Une règle se crée aussi en affectant une ligne : case **Créer une règle** ([Affecter une ligne à des comptes](doc:bank/assign)).

## Appliquer les règles

Dans **Rapprochement**, une ligne reconnue montre la règle en proposition et un bouton **Comptabiliser** ; **Comptabiliser par les règles** passe toutes celles du compte affiché.

> [!warn] Attention
> - Le texte est cherché **tel quel** dans le libellé : « CERTIFICATION CHEQUE » ne reconnaît pas « CHEQUE CERTIFIE ». Ajoutez les variantes avec `|`.
> - Les règles fournies avec le plan tiennent compte des accents : « INTÉRÊTS » n'est pas reconnu par « INTERETS ».
> - Supprimer ou modifier une règle ne change pas les lignes déjà comptabilisées.

## Voir aussi

- [Rapprocher le relevé](doc:bank/reconcile)
