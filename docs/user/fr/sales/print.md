# Aperçu, impression et lien de la facture

Chaque facture a sa page, imprimable, et un lien à envoyer au client. Le code QR imprimé sur la facture mène à cette même page.

**Qui :** le module Clients. Le lien, lui, s'ouvre **sans connexion** : quiconque l'a voit la facture.

## L'aperçu

1. Dans **Clients › Factures**, cliquez **Aperçu** sur la ligne de la facture.
2. La facture s'affiche telle qu'elle sera imprimée.

   ![L'aperçu d'une facture : la langue (1), le lien (2), l'impression (3)](shot:sales-preview)
3. **Langue (1)** : *Français* ou *English*. Par défaut, l'anglais pour une facture en euros ou en dollars ou un client non-résident, le français sinon.
4. **Copier le lien (2)** copie l'adresse de la facture, dans la langue choisie ; **Ouvrir la page** l'ouvre dans un nouvel onglet.
5. **Imprimer / PDF (3)** ouvre la page et lance l'impression : choisissez *Enregistrer au format PDF* dans la fenêtre d'impression pour obtenir le PDF.
6. **Fermer**, ou un clic à côté, referme l'aperçu.

Le lien et l'impression arrivent quand la facture est enregistrée sur le serveur ; juste après sa création, attendez un instant.

## La page de la facture

La page montre l'en-tête de l'entité, le client, les lignes, les totaux, le montant en lettres, les coordonnées bancaires et le code QR. En haut, **EN / FR** change la langue et **Imprimer / PDF** imprime.

![La page de la facture, ouverte par son lien](shot:sales-public-page)

> [!warn] Attention
> - Le lien s'ouvre sans compte : ne l'envoyez qu'au client concerné. La page ne montre que cette facture.
> - Un **brouillon** n'a ni lien ni code QR : sa page affiche *Facture non disponible*. **Imprimer / PDF** l'imprime depuis Vanguard.
> - Le lien reste valable tant que la facture est due, puis 365 jours après son dernier mouvement (échéance, relance, encaissement, avoir) ; ensuite la page affiche *Lien expiré*.
> - Une facture qui porte un avoir l'annonce en tête de page ; entièrement créditée, elle est titrée *Annulée*.

## Voir aussi

- [Le modèle de facture](doc:sales/layout)
- [Brouillon, validation, comptabilisation](doc:sales/lifecycle)
