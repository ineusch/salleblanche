# Textes TestFlight

À copier dans App Store Connect, onglet TestFlight. Rien ici n'est encore envoyé à Apple.

## Informations générales

| Champ | Valeur |
| --- | --- |
| Nom de l'app | Racktopia |
| Identifiant | `com.neuschwander.racktopia` (définitif après le premier envoi) |
| Référence interne (SKU) | `racktopia` |
| Langue principale | Anglais, avec une version française |
| Catégorie | Jeux, Simulation (et Stratégie) |
| Adresse pour les avis | à choisir : elle sera visible des testeurs |
| Confidentialité | https://salleblanche.neuschwander.com/confidentialite/ (elle décrit la version web ; celle de l'app est dans l'app) |
| Connexion requise | Non |
| Chiffrement | Aucun, déjà déclaré dans l'app |

## Description de la bêta

### Français

Vous reprenez une salle de serveurs presque vide. Faites-en un opérateur mondial.

Achetez des serveurs, alimentez-les, refroidissez-les, puis vendez leur puissance au marché ou à des clients qui paient mieux, mais ne pardonnent pas les coupures. En cinq chapitres, vous ouvrez des campus à Paris, en Norvège ou à Singapour, recrutez une équipe et affrontez Ostral, un concurrent sans gêne, dans la course au calcul du siècle.

Une partie dure 10 à 12 heures. Il n'y a ni publicité, ni compte, ni achat dans cette version. Le jeu fonctionne sans connexion et ne collecte aucune donnée.

### English

You take over a nearly empty server room. Turn it into a global operator.

Buy servers, power them, cool them, then sell their computing power to the open market or to clients who pay more but don't forgive outages. Across five chapters you open campuses in Paris, Norway or Singapore, hire a team and take on Ostral, a shameless competitor, in the race for the computation of the century.

A full game lasts 10 to 12 hours. This version has no ads, no account and no purchases. It works offline and collects no data.

## Quoi tester

### Français

Merci d'essayer Racktopia. Jouez normalement, et dites-nous surtout :

1. **Les dix premières minutes.** Avez-vous su quoi faire ? Où avez-vous hésité ?
2. **La sauvegarde.** Fermez l'app complètement, rouvrez-la : la partie doit reprendre au même endroit.
3. **Le chapitre 4.** Y a-t-il des moments où vous n'avez plus rien à faire ?
4. **L'affichage.** Texte coupé, bouton caché, écran à la verticale ou à l'horizontale sur iPad.
5. **Le confort.** Vibrations, sons, chauffe ou batterie qui baisse vite.

Vous jouez déjà sur le site ? Sur le site : Réglages, « Copies, fichier et transfert », « Garder dans un fichier ». Dans l'app : même écran, « Ouvrir un fichier ».

Pour envoyer un avis, faites une capture d'écran dans l'app, puis touchez « Partager l'avis sur la bêta ».

### English

Thank you for trying Racktopia. Play as you normally would, and please tell us about:

1. **The first ten minutes.** Did you know what to do? Where did you hesitate?
2. **Saving.** Close the app completely and open it again: your game should resume where you left it.
3. **Chapter 4.** Are there moments when you have nothing left to do?
4. **Display.** Cut-off text, hidden buttons, portrait or landscape on iPad.
5. **Comfort.** Vibration, sounds, heat or fast battery drain.

Already playing on the website? On the site: Settings, “Copies, file and transfer”, “Keep in a file”. In the app: same screen, “Open a file”.

To send feedback, take a screenshot in the app, then tap “Share Beta Feedback”.

## Notes pour la validation d'Apple (testeurs externes, en anglais)

Racktopia is a complete single-player management game. No account or sign-in is needed: tap “Start” and follow the tutorial (about five minutes).

All game code and assets are bundled inside the app. Nothing is downloaded at runtime and the game is fully playable offline. The app uses native features: haptic feedback on iPhone, the system share sheet for scores and game files, file-based saves, and it follows the system text size, appearance and language (English and French).

There are no ads, no purchases, no user accounts and no data collection. The only external links open in Safari: the problem report page and the French data protection authority.

The game is suitable for all ages. Companies, clients and characters are fictional.

## Avant le premier envoi

- [ ] Compte Apple Developer
- [ ] Vérifier que « Racktopia » est libre dans App Store Connect
- [ ] Certificat de distribution, profil et clé App Store Connect, rangés dans les secrets GitHub du dépôt
- [ ] Adresse pour les avis
- [ ] Vérifier que les libellés des boutons cités plus haut sont toujours ceux du jeu
