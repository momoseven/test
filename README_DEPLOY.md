# Cabinet Aurélie Moreau — Guide d'auto-hébergement

Ce guide vous explique comment héberger le site sur **votre propre serveur** (VPS Ubuntu/Debian recommandé) en utilisant Docker + Docker Compose.

---

## 1. Prérequis serveur

- Un VPS avec **Ubuntu 22.04+** ou Debian 12 (minimum 1 vCPU, 1 Go RAM, 20 Go disque)
- Un **nom de domaine** pointant vers l'IP du VPS (enregistrement DNS de type A)
- **Docker** + **Docker Compose v2** installés

```bash
# Installation rapide Docker sur Ubuntu/Debian
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER
# se déconnecter / reconnecter ensuite
```

---

## 2. Récupérer le code

Depuis Emergent, poussez le code sur **GitHub** (bouton "Save to GitHub" dans l'interface), puis :

```bash
git clone https://github.com/<votre-compte>/<votre-repo>.git aurelie-nutrition
cd aurelie-nutrition
```

---

## 3. Configurer les variables d'environnement

```bash
cp .env.example .env
nano .env
```

Renseignez :

| Variable | Description |
|----------|-------------|
| `PUBLIC_URL` | URL publique finale (ex. `https://aurelienutrition.fr`) |
| `DB_NAME` | Nom de la base Mongo (laisser `aurelie_nutrition`) |
| `JWT_SECRET` | Clé hexadécimale 64 caractères. Générer avec :<br/> `python3 -c "import secrets;print(secrets.token_hex(32))"` |
| `RESEND_API_KEY` | Clé Resend (commence par `re_`). Voir https://resend.com |
| `SENDER_EMAIL` | Adresse d'envoi (idéalement sur un domaine vérifié sur Resend) |

> ⚠️ **Important** : `PUBLIC_URL` est utilisé à la fois côté backend (CORS + liens dans les emails) **et** côté frontend (compilé dans le bundle React). Si vous changez cette URL après le build initial, il faudra reconstruire l'image frontend.

---

## 4. Lancer la stack

```bash
docker compose up -d --build
```

Cela crée 3 conteneurs :
- `aurelie-mongo` (base de données — volume `mongo_data` persistant)
- `aurelie-backend` (FastAPI sur le port interne 8001)
- `aurelie-frontend` (Nginx sur le port **80** de l'hôte → expose le site)

Vérifier les logs :
```bash
docker compose logs -f backend
docker compose logs -f frontend
```

---

## 5. Première connexion

1. Ouvrir `http://<votre-ip>` ou `http://localhost` → le site doit charger
2. Aller sur `http://<votre-ip>/admin/setup` → créer le compte administrateur (cette page n'est disponible **qu'une seule fois**)
3. Se connecter sur `/admin/login` avec les identifiants créés
4. Dans le dashboard, configurer les horaires et les jours fériés

---

## 6. Mettre en place HTTPS (recommandé en prod)

### Option A — Caddy (le plus simple, certificat Let's Encrypt automatique)

Créer un fichier `Caddyfile` à la racine :
```
aurelienutrition.fr {
    reverse_proxy localhost:80
}
```

Puis :
```bash
docker run -d --name caddy --network host \
  -v ./Caddyfile:/etc/caddy/Caddyfile \
  -v caddy_data:/data \
  caddy:2
```

### Option B — Nginx + certbot (sur l'hôte)

Modifier `docker-compose.yml` pour exposer `frontend` sur `127.0.0.1:8080` au lieu de `:80`, puis configurer Nginx hôte :

```nginx
server {
    listen 80;
    server_name aurelienutrition.fr;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl http2;
    server_name aurelienutrition.fr;
    # certbot remplira les chemins ssl_certificate / ssl_certificate_key

    location / {
        proxy_pass http://127.0.0.1:8080;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Puis générer le certificat :
```bash
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d aurelienutrition.fr
```

---

## 7. Configurer Resend (emails)

Pour que **tous les emails** (confirmation patient, notification admin, rappel J-1, reset mot de passe) partent vraiment :

1. Créer un compte sur https://resend.com
2. **Vérifier votre domaine** dans Resend → ajouter les enregistrements DNS demandés
3. Mettre dans `.env` :
   - `RESEND_API_KEY=re_...`
   - `SENDER_EMAIL=contact@votredomaine.com` (une adresse du domaine vérifié)
4. Redémarrer le backend : `docker compose restart backend`

Sans domaine vérifié, Resend n'enverra que vers l'adresse du compte Resend (mode test).

---

## 8. Sauvegardes MongoDB

```bash
# Backup quotidien
docker exec aurelie-mongo mongodump --db aurelie_nutrition --archive=/tmp/dump.gz --gzip
docker cp aurelie-mongo:/tmp/dump.gz ./backups/$(date +%Y%m%d).gz
```

À ajouter dans un cron :
```cron
0 3 * * * cd /chemin/vers/aurelie-nutrition && /usr/bin/docker exec aurelie-mongo sh -c 'mongodump --db aurelie_nutrition --archive --gzip' > backups/$(date +\%Y\%m\%d).archive.gz
```

---

## 9. Mettre à jour le site

```bash
git pull
docker compose up -d --build
```

> ⚠️ Si vous changez `PUBLIC_URL`, il faut forcer la reconstruction du frontend :
> ```bash
> docker compose build --no-cache frontend
> docker compose up -d
> ```

---

## 10. Commandes utiles

| Commande | Action |
|----------|--------|
| `docker compose ps` | Voir l'état des conteneurs |
| `docker compose logs -f` | Suivre tous les logs |
| `docker compose restart backend` | Redémarrer le backend |
| `docker compose down` | Tout arrêter (volumes conservés) |
| `docker compose down -v` | Tout arrêter + **supprimer la base** ⚠️ |
| `docker exec -it aurelie-mongo mongosh aurelie_nutrition` | Accéder au shell Mongo |
| `docker exec -it aurelie-backend bash` | Shell dans le backend |

---

## 11. Architecture déployée

```
                 ┌──────────────┐
   Internet  ──► │  Caddy/Nginx │  (port 443, HTTPS, sur l'hôte)
                 └──────┬───────┘
                        │
                 ┌──────▼───────────────┐
                 │  frontend (Nginx 80) │  ← sert le build React
                 │  + reverse-proxy /api│
                 └──────┬───────────────┘
                        │
                 ┌──────▼─────────┐
                 │  backend 8001  │ ← FastAPI + uvicorn 2 workers
                 └──────┬─────────┘
                        │
                 ┌──────▼─────────┐
                 │  MongoDB 27017 │ ← volume persistant
                 └────────────────┘
```

---

## 12. Sécurité — checklist avant mise en prod

- [ ] Changer `JWT_SECRET` (clé unique, 64 caractères hex)
- [ ] Ne **JAMAIS** exposer le port 27017 (Mongo) sur Internet
- [ ] Activer HTTPS (Caddy ou Let's Encrypt)
- [ ] Vérifier un domaine sur Resend pour les emails
- [ ] Configurer un firewall (`ufw allow 22, 80, 443` uniquement)
- [ ] Mettre en place des sauvegardes automatiques de MongoDB
- [ ] Surveiller les logs : `docker compose logs --tail=100 -f`

---

Besoin d'aide ? Le code reste fonctionnel sans modification — il suffit de renseigner correctement les variables d'environnement avant `docker compose up`.
