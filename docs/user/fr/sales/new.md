# Créer une facture

Une facture se prépare dans **Clients › Nouvelle facture** : le client, ses lignes, la TVA et la retenue à la source de chaque ligne. Elle peut rester en brouillon, être validée (numérotée) ou être comptabilisée tout de suite.

**Qui :** quiconque a le module Clients dans l'entité prépare, enregistre et valide. Comptabiliser demande un rôle qui comptabilise : administrateur, associé, responsable administratif et financier, manager ou comptable.

## Remplir la facture

![Une facture en cours : l'en-tête (1), les lignes (2), les totaux (3), les boutons (4)](shot:sales-new-form)

1. Ouvrez **Clients › Nouvelle facture**.
2. **En-tête (1)** :
   - **Client** : choisir le client reprend sa devise, son compte bancaire, sa retenue par défaut et son régime.
   - **Régime du client** : *Normal* applique les règles de TVA de l'entité ; *GTA · sous-traitant enregistré* met la TVA à 0 % avec sa mention. Le choix ne vaut que pour cette facture.
   - **N° de facture** : laissez vide, le numéro est donné à la validation (`IN2611-0001`, une série par mois). Ne le tapez que pour reprendre une ancienne facture (40 caractères au plus, unique dans l'entité).
   - **Date** : l'échéance en découle, selon le délai de la fiche client (affiché à côté : *échéance 30 j*).
   - **Devise** et **Mission** (facultative).
   - **Bloc bancaire imprimé** : le compte dont les coordonnées s'impriment sur la facture (le favori ★ dans la devise est proposé).
3. **Lignes (2)** : pour chacune, la **Désignation**, la **Qté**, le **P.U.** et la **Catégorie** (Audit, Fiscal, Juridique, Conseil, IT, Autre). **+ ligne** en ajoute une ; **×** la retire.
   - **TVA** : laissez la valeur proposée (la règle du régime et de la catégorie) ou forcez un autre code.
   - **WHT** : *7 %* si le client retient la retenue à la source sur cette ligne, sinon *Non applicable*.
   - **Compte de produit** : le compte proposé, ou tout autre compte de produit (classe 7).
4. **Totaux (3)** : Total HT, TVA, Total TTC, la retenue si une ligne la porte, et le **Net à payer**. Dessous, l'**écriture prévue** montre ce qui sera passé dans les livres.
5. **Boutons (4)** :
   - **Garder en brouillon** : la facture reste modifiable.
   - **Valider** : elle est numérotée et figée, mais pas encore dans les livres.
   - **Comptabiliser** : elle est validée, numérotée et passée dans le journal des ventes.

Une ligne sans désignation ou sans prix lisible est ignorée à l'enregistrement.

## Une facture en devise

Pour une devise autre que celle de l'entité (USD, EUR…), un champ **taux** apparaît : *1 USD = … MRU*. Il est obligatoire, même pour un brouillon ; le dernier taux enregistré est rappelé en survolant le champ.

![Le taux d'une facture en USD](shot:sales-new-currency)

## L'aide « ? »

Le bouton **?** à droite du formulaire ouvre l'aide : comment la taxe est choisie (code forcé sur la ligne, sinon la règle, sinon celui de l'entité), la TVA et la retenue, le régime de la facture et la liste des codes de TVA de l'entité. **×** la replie ; Vanguard se souvient de votre choix.

![L'aide de la facture](shot:sales-new-help)

## Ce qui est passé dans les livres

À la comptabilisation, dans le journal des ventes, à la date de la facture :

| Compte | Débit | Crédit |
|---|---|---|
| Compte auxiliaire du client | net à payer | |
| Retenue à la source à récupérer (si une ligne la porte) | montant retenu | |
| Compte de produit de chaque ligne | | total HT de la ligne |
| TVA collectée | | TVA |

> [!tip] Bon à savoir
> - La retenue de 7 % se calcule sur le HT des lignes qui la portent ; la TVA reste due sur tout le HT. Une facture n'a qu'un code de retenue.
> - Le mode de paiement imprimé est toujours *Virement*.
> - Une facture ne se comptabilise pas dans une période verrouillée, ni dans une période en clôture douce sauf par un associé.

## Voir aussi

- [Brouillon, validation, comptabilisation](doc:sales/lifecycle)
- [Les fiches clients](doc:sales/customers)
- [La retenue à la source subie](doc:sales/wht)
