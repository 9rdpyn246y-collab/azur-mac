# Azur Mac

L'interface graphique de Claude sur Mac : une sphère bleue à qui tu parles, et qui agit sur ton ordinateur avec Claude Code.

## Installer
1. Télécharge le `.dmg` de la dernière [Release](../../releases/latest), ouvre-le et glisse Azur Mac dans Applications.
2. Première ouverture : macOS bloque les apps sans compte développeur Apple. Va dans Réglages > Confidentialité et sécurité, puis « Ouvrir quand même » (ou clic droit > Ouvrir sur les anciens macOS).
3. Si Claude Code manque ou n'est pas connecté, Azur te donne la commande à coller dans le Terminal.

Depuis le code : `bash build.sh` (installe et ouvre), `bash make-dmg.sh` (fabrique le .dmg).

## Ce qu'Azur peut faire sans demander
- Lire dans `~/Azur`, le Bureau, Documents et Téléchargements, et lancer des commandes qui ne font que lire.
- Chercher sur le web.
- Tenir sa mémoire à jour dans `~/Azur/memoire.md` (un simple fichier texte, que tu peux lire et corriger).

Tout le reste (écrire, déplacer, supprimer, ouvrir une page, lancer une commande qui agit…) affiche une demande d'accord. « Toujours » ne vaut que pour cette action précise, jusqu'à la fermeture de l'app. Les clés et mots de passe (`~/.ssh`, trousseau, `.env`…) sont interdits de lecture par ses outils de fichiers.

## Le donner à quelqu'un
L'app ne contient aucun compte. Chacun connecte son propre compte Claude sur son Mac, et garde ses fichiers, sa mémoire et sa conversation.

## Le mode Holo
Bouton « Holo » en haut, ou dis « mode holo ». La caméra sert de fond et à suivre tes mains : l'image reste sur ton Mac, rien n'est enregistré ni envoyé. Sans caméra, tout marche à la souris.
- Pince (pouce et index) : attraper une fenêtre, appuyer sur une icône, tourner la Terre
- Pince à deux mains : agrandir ou zoomer
- Mains ouvertes et proches, puis écarte les bras : tout fermer (« rouvre » pour revenir)
- Les demandes d'accord ne se valident qu'à la souris, jamais à la main, pour éviter un geste par erreur.
Les caméras en direct viennent de YouTube : si l'une est coupée, demande-en une autre à Azur.
Contours de la Terre : Natural Earth (domaine public), via world-atlas (licence ISC).

## Raccourcis
- ⌥⇧J : ouvrir Azur depuis n'importe où
- ⌘⇧M : mode sphère
- Entrée : envoyer ; Maj+Entrée : aller à la ligne

## Versions
Une version = un numéro dans `Info.plist` + une section dans `CHANGELOG.md`. En envoyant sur `main`, GitHub compile, essaie l'app et publie la Release. L'app propose ensuite la mise à jour toute seule. Après une mise à jour, macOS peut redemander l'accès au micro.
