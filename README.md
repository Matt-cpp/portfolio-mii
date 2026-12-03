# Portfolio de Matt (avec Mii)

Site portfolio **100 % statique** : HTML, CSS et JavaScript vanilla, sans framework, sans build, sans dépendance.

```
.
├── index.html          # la page (une seule page avec ancres)
├── css/style.css       # styles (thème clair/sombre, responsive)
├── js/main.js          # Mii, bulle, projets, navigation, thème
├── assets/
│   ├── mii/
│   │   ├── mii.png         # à fournir : Mii de face, fond transparent
│   │   ├── mii-wave.png    # optionnel : Mii qui salue
│   │   └── mii-pose-1.png… # optionnel : poses prises au clic
│   └── projects/           # captures d'écran des projets
└── README.md
```

## Lancer en local

Ouvrir `index.html` dans un navigateur suffit.

## Remplacer le Mii

1. Exporte ton Mii **de face, sur fond transparent**, en PNG carré (512 × 512 px conseillé).
2. Enregistre-le sous `assets/mii/mii.png`. Il est utilisé à trois endroits : accueil, logo de la barre de navigation et favicon.
3. *(Optionnel)* Ajoute `assets/mii/mii-wave.png`, le même Mii qui salue, **au même cadrage** que `mii.png`.
   - S'il existe, le Mii salue au survol / clic.
   - Sinon, il fait un petit rebond.
4. *(Optionnel)* Ajoute d'autres poses nommées `mii-pose-1.png`, `mii-pose-2.png`, `mii-pose-3.png`… (numérotation continue, même cadrage). À chaque clic, le Mii prend une pose au hasard, différente de la précédente, pendant 2 s.

Tant que `mii.png` est absent, un cercle gris « Mii ici » s'affiche à la place.

Les messages de la bulle se modifient dans `js/main.js`, objet `TEXTS.fr` (`greeting` pour le premier message, `reactions` pour la liste des réponses).

## Ajouter un projet

Dans `js/main.js`, section **2. Projets**, ajoute un objet au tableau `projects` (un modèle commenté est fourni) :

```js
{
  title: 'Mon projet',
  context: 'Projet universitaire',            // optionnel
  description: 'Ce que fait le projet, en une ou deux phrases.',
  tech: ['Rust', 'Linux'],                     // affichées en badges
  github: 'https://github.com/moi/mon-projet', // ou null
  demo: null,                                  // ou une URL
  image: 'assets/projects/mon-projet.png',     // ou null
  imageAlt: "Capture d'écran de mon projet",
},
```

- Les captures vont dans `assets/projects/` (format 16:9 conseillé, ~1200 × 675 px, en `.webp` ou `.png`).
- Une entrée `{ placeholder: true }` affiche une carte « Projet à venir » : supprime-la quand tu as un vrai projet.
- L'ordre du tableau est l'ordre d'affichage.

## Compléter les `TODO`

Cherche-les tous d'un coup :

```sh
grep -rn "TODO" index.html js/ css/
```

Principaux : e-mail, GitHub, LinkedIn (section Contact), URL du site dans les balises Open Graph (`<head>`), dates du parcours.

## Déployer

### Sur un serveur Nginx

Copie les fichiers sur le serveur :

```sh
rsync -av --delete --exclude 'BRIEF_PORTFOLIO.md' ./ user@mon-serveur:/var/www/portfolio/
```

Puis un bloc serveur minimal :

```nginx
server {
    listen 80;
    server_name portfolio.example.com;

    root /var/www/portfolio;
    index index.html;

    location / {
        try_files $uri $uri/ =404;
    }

    # Cache long pour les images, CSS et JS
    location ~* \.(png|jpg|jpeg|webp|svg|css|js)$ {
        expires 7d;
        add_header Cache-Control "public";
    }
}
```

```sh
sudo nginx -t && sudo systemctl reload nginx
# HTTPS avec Let's Encrypt :
sudo certbot --nginx -d portfolio.example.com
```

Avec **Caddy** (HTTPS automatique), le `Caddyfile` se résume à :

```caddy
portfolio.example.com {
    root * /var/www/portfolio
    file_server
}
```

### Sur GitHub Pages

1. Crée un dépôt (par ex. `portfolio`, ou `<ton-pseudo>.github.io` pour l'avoir à la racine).
2. Pousse les fichiers :
   ```sh
   git init
   git add .
   git commit -m "Portfolio"
   git branch -M main
   git remote add origin git@github.com:<ton-pseudo>/portfolio.git
   git push -u origin main
   ```
3. Sur GitHub : **Settings → Pages → Build and deployment → Source : Deploy from a branch**, branche `main`, dossier `/ (root)`.
4. Le site est en ligne quelques minutes plus tard sur `https://<ton-pseudo>.github.io/portfolio/`.

Tous les chemins du site sont relatifs : il fonctionne aussi dans un sous-dossier.

Une fois l'URL connue, mets à jour `og:url` et `og:image` dans `index.html` (les balises Open Graph demandent des URL absolues).

## Ajouter une version anglaise plus tard

- Les textes générés en JS sont regroupés dans `TEXTS` (`js/main.js`) : ajoute une clé `en`.
- Copie `index.html` dans `en/index.html`, traduis le contenu, passe `<html lang="en">` et corrige les chemins (`../css/style.css`, `../js/main.js`, `../assets/...`).
- Décommente la balise `<link rel="alternate" hreflang="en">` dans le `<head>`.

## Accessibilité

- HTML sémantique, lien d'évitement, focus clavier visible.
- Le Mii est un vrai `<button>` : il réagit aussi à Entrée / Espace.
- La bulle est annoncée en entier aux lecteurs d'écran (pas lettre par lettre).
- Avec `prefers-reduced-motion: reduce`, toutes les animations sont coupées et le texte s'affiche directement.
- Thème sombre automatique (`prefers-color-scheme`) et bouton pour basculer, choix mémorisé.

---

Mii est une marque de Nintendo. Ce site n'est pas affilié à Nintendo.
