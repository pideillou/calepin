# Calepin

Le carnet de scores pour les jeux de cartes, de dés et de plein air. L'app est pensée pour être lisible par tout le monde, y compris les personnes âgées : gros boutons, texte agrandissable, contraste élevé, aucun geste caché.

Le même code web sert à deux choses :

- l'**APK Android**, construit avec Capacitor ;
- la **PWA pour iPhone**, servie par le site de téléchargement.

## Contenu du dossier

```
www/                  l'app (HTML, CSS, JS en modules, sans étape de build)
  js/model/           règles et calculs (Tarot, Belote, Yam's, Mölkky, catalogue des jeux, sauvegarde)
  js/view/ecrans.js   rendu des écrans
  js/main.js          contrôleur : navigation et actions
  sw.js               service worker (hors ligne pour la PWA)
site/                 page de téléchargement (APK + lien vers la PWA)
android/              projet Android généré par Capacitor (icônes et écran de démarrage inclus)
assets/               sources des icônes et de l'écran de démarrage
scripts/              assemblage du site
tests/                tests des calculs de score
```

## Jeux disponibles

Tarot (3 à 5 joueurs, calcul automatique), Belote (calcul automatique), Coinche, Skyjo, Uno, Rami, 6 qui prend, Barbu, Yam's (grille complète), Scrabble, Rummikub, Mölkky (50 pile, retour à 25, élimination après 3 ratés), Pétanque, et un compteur libre.

Pour ajouter un jeu à saisie simple, il suffit d'ajouter une entrée dans `JEUX` (fichier `www/js/model/partie.js`).

## Prérequis

- Node.js 22 ou plus récent
- Android Studio avec le SDK Android (pour construire l'APK)
- Java, seulement pour `npm run valider` (validateur W3C)

## Premiers pas

```
npm install
npm test
```

Pour essayer l'app dans le navigateur :

```
npx serve www
```

## Construire l'APK

```
npm run android
```

La commande copie `www/` dans le projet Android puis ouvre Android Studio. Ensuite :

- APK de test : dans le menu **Build**, lancez la génération d'un APK (le libellé exact change selon la version d'Android Studio) ;
- APK à distribuer sur le site : dans le menu **Build**, choisissez la génération d'un APK **signé**, puis créez une clé de signature. Gardez cette clé en lieu sûr : sans elle, impossible de publier une mise à jour qui s'installe par-dessus l'ancienne version.

En ligne de commande, `npm run apk` construit l'APK de test (Java doit être configuré, par exemple celui fourni avec Android Studio).

## Préparer le site

```
npm run site
```

Le dossier `dist/` contient tout ce qu'il faut mettre en ligne :

- `index.html` : la page de téléchargement ;
- `app/` : la PWA pour iPhone ;
- `calepin.apk` : copié automatiquement s'il a été construit (version signée en priorité).

Le site doit être servi en HTTPS pour que la PWA fonctionne hors ligne.

## Publier une mise à jour

1. Changer `VERSION` dans `www/js/main.js` et dans `www/sw.js` (sinon les iPhone gardent l'ancienne version en cache).
2. Augmenter `versionCode` et `versionName` dans `android/app/build.gradle`.
3. Reconstruire l'APK signé, puis lancer `npm run site` et remettre `dist/` en ligne.

## Vérifier le code

```
npm test          tests des calculs (Tarot, Belote, Yam's, Mölkky, fins de partie)
npm run valider   validation W3C du HTML et du CSS
```

## Limites de la version 1.0

- Pas encore de publicité ni d'achats intégrés.
- Tarot : le chelem n'est pas géré.
- Belote : en cas d'égalité (litige), chaque équipe marque ses points.
- Coinche : saisie libre des points par équipe, sans calcul des contrats.

## Licences

Polices Atkinson Hyperlegible et Patrick Hand sous licence SIL Open Font License 1.1 (fichiers dans `www/fonts/`). Capacitor est sous licence MIT.
