# Changelog

## [0.3.0](https://github.com/masiwanaitahmed-glitch/ha-glass-cards/compare/v0.2.0...v0.3.0) (2026-12-13)


### Nouveautés

* **transport:** cacher des destinations, et filtre de destinations pour l'intégration IDFM ([#36](https://github.com/masiwanaitahmed-glitch/ha-glass-cards/issues/36)) ([963905d](https://github.com/masiwanaitahmed-glitch/ha-glass-cards/commit/963905dac6e0cc7ec343ff430a1b4c0942de3d7a))
* vérifier chaque PR dans un vrai Home Assistant, et installer une version en un appui ([#28](https://github.com/masiwanaitahmed-glitch/ha-glass-cards/issues/28)) ([6a3fafe](https://github.com/masiwanaitahmed-glitch/ha-glass-cards/commit/6a3fafe4f9f114123201f0401eb60320ef7a4d18))
* vues en sections pour déplacer et modifier chaque card ([#25](https://github.com/masiwanaitahmed-glitch/ha-glass-cards/issues/25)) ([9b40bde](https://github.com/masiwanaitahmed-glitch/ha-glass-cards/commit/9b40bded49560c2cd917a52ad9e4f153efb8cda1))


### Corrections

* bouton « Installer la version » avec un champ jamais rempli, doc côté contributeurs ([#29](https://github.com/masiwanaitahmed-glitch/ha-glass-cards/issues/29)) ([8b688e7](https://github.com/masiwanaitahmed-glitch/ha-glass-cards/commit/8b688e72f8d60588d521777ed52eb5d61affb751))
* **details:** curseur rond à la place de la barre sombre pour la température de blanc ([#39](https://github.com/masiwanaitahmed-glitch/ha-glass-cards/issues/39)) ([475bc64](https://github.com/masiwanaitahmed-glitch/ha-glass-cards/commit/475bc64c43ac3d178126cba893aae4143670dc7c))
* l'appui court sur mobile n'ouvre plus un panneau qui se referme aussitôt ([#24](https://github.com/masiwanaitahmed-glitch/ha-glass-cards/issues/24)) ([d3c380a](https://github.com/masiwanaitahmed-glitch/ha-glass-cards/commit/d3c380a0152c4da7c9a3fdb536ad8a31ed117005))
* menus et fenêtres de Home Assistant lisibles avec les thèmes Glass ([#26](https://github.com/masiwanaitahmed-glitch/ha-glass-cards/issues/26)) ([29ca151](https://github.com/masiwanaitahmed-glitch/ha-glass-cards/commit/29ca151e4daa55898ead0fb9400567a99d953f21))
* **nav:** barre stable au changement de vue et icône active à jour ([#22](https://github.com/masiwanaitahmed-glitch/ha-glass-cards/issues/22)) ([3a725ba](https://github.com/masiwanaitahmed-glitch/ha-glass-cards/commit/3a725bab547d6500cc278a310a7aa4e1fb70818d))
* pastilles sur toute la largeur, et code migré en TypeScript + Lit ([#33](https://github.com/masiwanaitahmed-glitch/ha-glass-cards/issues/33)) ([a6214b2](https://github.com/masiwanaitahmed-glitch/ha-glass-cards/commit/a6214b2a92182e8aac72b5855fcf68a3a4085ccc))
* **room:** même hauteur minimale que les tuiles (150 px) ([#37](https://github.com/masiwanaitahmed-glitch/ha-glass-cards/issues/37)) ([51caebf](https://github.com/masiwanaitahmed-glitch/ha-glass-cards/commit/51caebfbba97dfef6719dc755dc143eaf93e6b69))
* **tile:** le survol à la souris ne règle plus la valeur après un appui long ([#40](https://github.com/masiwanaitahmed-glitch/ha-glass-cards/issues/40)) ([cacf118](https://github.com/masiwanaitahmed-glitch/ha-glass-cards/commit/cacf1188c2eef1b30f894bcdd95808ac57eb0459))


### Documentation

* documentation plus concise et workflows réorganisés ([#35](https://github.com/masiwanaitahmed-glitch/ha-glass-cards/issues/35)) ([3759150](https://github.com/masiwanaitahmed-glitch/ha-glass-cards/commit/375915068e7e9bd5f2f690055c911c8dfede8fc6))
* guide de tout ce qui tourne automatiquement ([#31](https://github.com/masiwanaitahmed-glitch/ha-glass-cards/issues/31)) ([8395414](https://github.com/masiwanaitahmed-glitch/ha-glass-cards/commit/8395414a58c2720da548473594b34cba6d9f4b10))
* mise à jour, remplacer aussi les thèmes ([#30](https://github.com/masiwanaitahmed-glitch/ha-glass-cards/issues/30)) ([0e36120](https://github.com/masiwanaitahmed-glitch/ha-glass-cards/commit/0e3612039a77ad8caa528955143632edf2c69f95))
* mosaïque des cards dans le README et vue grand écran réorganisée ([#38](https://github.com/masiwanaitahmed-glitch/ha-glass-cards/issues/38)) ([5db1a4f](https://github.com/masiwanaitahmed-glitch/ha-glass-cards/commit/5db1a4ffbd3c52049d837a97c7b1bbe402b37b42))

## [0.2.0](https://github.com/masiwanaitahmed-glitch/ha-glass-cards/compare/v0.1.0...v0.2.0) (2026-12-12)


### ⚠ BREAKING CHANGES

* `custom:glass-scenes-card` n'existe plus. Une configuration qui l'utilise affiche une erreur : retirez la card ou remplacez-la par des tuiles (`glass-tile-card`) sur des scripts.

### Nouveautés

* assistant de démarrage qui crée un tableau de bord complet ([#16](https://github.com/masiwanaitahmed-glitch/ha-glass-cards/issues/16)) ([4b41bb1](https://github.com/masiwanaitahmed-glitch/ha-glass-cards/commit/4b41bb1cb29c7b586333c22484f872a374caa3da))
* carte transports avec les prochains départs Île-de-France Mobilités ([#11](https://github.com/masiwanaitahmed-glitch/ha-glass-cards/issues/11)) ([bfccffe](https://github.com/masiwanaitahmed-glitch/ha-glass-cards/commit/bfccffe0187001fe9505fd28d9c1a1f887a1d677))
* commande « nouvelle-card » pour créer une card en une fois ([#14](https://github.com/masiwanaitahmed-glitch/ha-glass-cards/issues/14)) ([17fd110](https://github.com/masiwanaitahmed-glitch/ha-glass-cards/commit/17fd11095628f6ffe6b9d7e952f66c067f95f843))
* éditeur visuel complet, sans YAML ([#15](https://github.com/masiwanaitahmed-glitch/ha-glass-cards/issues/15)) ([9cf028a](https://github.com/masiwanaitahmed-glitch/ha-glass-cards/commit/9cf028a5814ae36741b551902bf491ba4895db9d))
* retirer la carte Scènes ([#18](https://github.com/masiwanaitahmed-glitch/ha-glass-cards/issues/18)) ([c575b46](https://github.com/masiwanaitahmed-glitch/ha-glass-cards/commit/c575b46bf37a5256c7abbbd3d5fe5436e21c6ace))
* site vitrine pour présenter la bibliothèque ([#13](https://github.com/masiwanaitahmed-glitch/ha-glass-cards/issues/13)) ([66ac382](https://github.com/masiwanaitahmed-glitch/ha-glass-cards/commit/66ac3829680876f6d691704b34ef7fe8fcfd116a))
* une seule source de vérité pour la documentation des cards ([#19](https://github.com/masiwanaitahmed-glitch/ha-glass-cards/issues/19)) ([0692b5d](https://github.com/masiwanaitahmed-glitch/ha-glass-cards/commit/0692b5d7f7f0067e69d1c820816c3ffe4dd18a9c))


### Documentation

* guide complet pour les contributeurs ([#8](https://github.com/masiwanaitahmed-glitch/ha-glass-cards/issues/8)) ([8863e4a](https://github.com/masiwanaitahmed-glitch/ha-glass-cards/commit/8863e4a12a22c3e70b6ed98ca7e1e552e554eaf8))
* README et site vitrine alignés sur les dernières fonctions ([#17](https://github.com/masiwanaitahmed-glitch/ha-glass-cards/issues/17)) ([00023c0](https://github.com/masiwanaitahmed-glitch/ha-glass-cards/commit/00023c0e48e452e0ad51b0701cd635643e8d0bd0))
* vitrine du README avec captures, animation et démo en ligne ([#10](https://github.com/masiwanaitahmed-glitch/ha-glass-cards/issues/10)) ([ab49d69](https://github.com/masiwanaitahmed-glitch/ha-glass-cards/commit/ab49d6960258c6a9f7bbff6b6335f9a430c2f6e2))

## 0.1.0 (2026-12-11)


### Nouveautés

* bibliothèque Glass Cards et thèmes Glass Midnight, Frost, Pastel et Auto ([#2](https://github.com/masiwanaitahmed-glitch/ha-glass-cards/issues/2)) ([a7a5a32](https://github.com/masiwanaitahmed-glitch/ha-glass-cards/commit/a7a5a3233aeb542e19f994b4a88e66f3fa21a3ad))
* tableau de bord « Maison », démo et guide d'installation ([#3](https://github.com/masiwanaitahmed-glitch/ha-glass-cards/issues/3)) ([bde590c](https://github.com/masiwanaitahmed-glitch/ha-glass-cards/commit/bde590ccb680fd328834f28343269931bf44c7ff))
