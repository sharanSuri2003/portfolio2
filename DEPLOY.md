# Deploying sharansuri.in on a VPS behind Nginx

This site runs as a self-contained Next.js 16 standalone Node.js server (`output: "standalone"`) inside a hardened read-only Docker container (`read_only: true`, `cap_drop: ALL`, `no-new-privileges`, `noexec` tmpfs), bound only to `127.0.0.1:3000`, with Nginx terminating TLS and reverse-proxying public traffic.

## Architecture

```text
Internet (:80 / :443)
  -> Nginx (TLS via Let's Encrypt, www -> apex redirect, gzip, caching, security headers)
    -> 127.0.0.1:3000 (Docker container: sharansuri-web)
      -> Next.js standalone server (/, /work, /projects, /blog, /api/health, future /demos/<slug>)
```

Key files:
- `next.config.ts` — `output: "standalone"`, `compress: false` (Nginx handles gzip), Next.js Image Optimization enabled (`avif`/`webp`).
- `Dockerfile` & `docker-compose.yml` — multi-stage `node:22-alpine` build, non-root `nextjs` user, loopback-only port binding (`127.0.0.1:3000`), built-in container healthcheck on `/api/health`.
- `deploy/nginx/sharansuri.in.conf` — production Nginx reverse proxy config (HTTP -> HTTPS, `www.` -> apex, immutable caching for `/_next/static/`, moderate caching for public assets, clean URLs without `.html` quirks).
- `deploy/deploy.sh` — pull, rebuild, restart, verify `/api/health`, and prune dangling Docker images.
- `.env.example` — runtime and host-binding configuration template.

---

## 1. VPS Prerequisites

Tested on Ubuntu 22.04 / 24.04 or Debian 12 with:

1. **DNS records** pointing both `sharansuri.in` and `www.sharansuri.in` (`A` and optionally `AAAA`) to your VPS IP.
2. **Firewall** allowing only SSH (`22`), HTTP (`80`), and HTTPS (`443`) — port `3000` must remain loopback-only:
   ```bash
   sudo ufw allow OpenSSH
   sudo ufw allow 'Nginx Full'
   sudo ufw enable
   ```
3. **Docker Engine + Docker Compose plugin**, **Nginx**, **Certbot**, and **curl/git**:
   ```bash
   sudo apt update
   sudo apt install -y git curl nginx certbot
   # Install Docker Engine + Compose plugin per https://docs.docker.com/engine/install/
   ```
   Ensure your deploy user can run Docker without `sudo` (re-login after adding):
   ```bash
   sudo usermod -aG docker "$USER"
   ```

---

## 2. Initial VPS Setup

### Step 1: Clone the repository

```bash
sudo mkdir -p /opt/sharansuri
sudo chown "$USER:$USER" /opt/sharansuri
git clone https://github.com/sharanSuri2003/portfolio2.git /opt/sharansuri
cd /opt/sharansuri
```

(Optional) Create `.env` from `.env.example` and configure private admin credentials (required if you want to sign in at `https://sharansuri.in/login`):

```bash
cp .env.example .env
# Generate a colon-delimited scrypt password hash + 32-byte SESSION_SECRET:
npm run hash-password
# Paste ADMIN_PASSWORD_HASH=... and SESSION_SECRET=... into .env
# Keep DATABASE_PATH=/app/data/portfolio.db (the Docker container default).
chmod 600 .env
```

> **Admin & SQLite persistence notes:**
> - `docker-compose.yml` mounts a persistent named Docker volume (`portfolio_data:/app/data`) whose ownership is pre-seeded to `nextjs:nodejs` (`1001:1001`) by the `Dockerfile`. Your SQLite database (WAL mode), admin sessions, live demo overrides, managed links, and visit logs survive every redeploy.
> - `/login` and `/admin` are intentionally unlinked from the public portfolio, emit `noindex, nofollow`, and are disallowed in `robots.txt`.
> - To back up SQLite cleanly on the VPS (WAL-safe):
>   ```bash
>   docker compose exec web node -e "const { DatabaseSync } = process.getBuiltinModule('node:sqlite'); const db = new DatabaseSync('/app/data/portfolio.db'); db.exec(\"VACUUM INTO '/tmp/portfolio-backup.db'\");"
>   docker compose cp web:/tmp/portfolio-backup.db "./portfolio-backup-$(date +%F).db"
>   docker compose exec web rm -f /tmp/portfolio-backup.db
>   ```

### Step 2: Build and start the Next.js container

```bash
./deploy/deploy.sh --no-pull
```

Confirm the app responds on loopback:

```bash
curl -i http://127.0.0.1:3000/api/health
```

### Step 3: Issue the initial Let's Encrypt TLS certificate

Create the Certbot webroot directory and issue a certificate covering both the apex and `www`:

```bash
sudo mkdir -p /var/www/certbot
sudo certbot certonly --standalone \
  -d sharansuri.in \
  -d www.sharansuri.in \
  --pre-hook "systemctl stop nginx" \
  --post-hook "systemctl start nginx"
```

Certificates will be written to `/etc/letsencrypt/live/sharansuri.in/`.

> **Tip (zero-downtime renewals):** Once Nginx is live with `sharansuri.in.conf` (Step 4), `/.well-known/acme-challenge/` is served from `/var/www/certbot`. If you prefer renewals without briefly stopping Nginx, switch the renewal config with:
> ```bash
> sudo certbot certonly --webroot -w /var/www/certbot \
>   -d sharansuri.in -d www.sharansuri.in \
>   --deploy-hook "systemctl reload nginx" --force-renewal
> ```

### Step 4: Enable the Nginx site

Symlink the repository's Nginx config into `sites-available` and `sites-enabled`:

```bash
sudo ln -sf /opt/sharansuri/deploy/nginx/sharansuri.in.conf /etc/nginx/sites-available/sharansuri.in
sudo ln -sf /etc/nginx/sites-available/sharansuri.in /etc/nginx/sites-enabled/sharansuri.in
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl reload nginx
```

### Step 5: Verify the deployment

```bash
# HTTP -> HTTPS and www -> apex redirects
curl -I http://sharansuri.in/
curl -I https://www.sharansuri.in/

# Live routes & healthcheck
curl -i https://sharansuri.in/api/health
curl -I https://sharansuri.in/
curl -I https://sharansuri.in/work
curl -I https://sharansuri.in/projects
curl -I https://sharansuri.in/blog

# Verify Certbot auto-renewal timer
sudo certbot renew --dry-run
```

---

## 3. Routine Redeploys

### Option A: Manual redeploy over SSH (zero setup)

```bash
ssh <user>@<vps-host> "cd /opt/sharansuri && ./deploy/deploy.sh"
```

`deploy/deploy.sh` pulls `main` (fast-forward only), rebuilds and swaps the container, waits for `http://127.0.0.1:3000/api/health` to return `200`, and prunes dangling images.

If you change `deploy/nginx/sharansuri.in.conf`, test and reload Nginx after pulling:

```bash
sudo nginx -t && sudo systemctl reload nginx
```

### Option B: Automated redeploy via GitHub Actions

`.github/workflows/nextjs.yml` always runs typecheck and production build verification on pushes and PRs to `main`. Its optional `deploy` job stays skipped (without failing CI) until you opt in:

1. In GitHub repo **Settings -> Secrets and variables -> Actions**:
   - **Variables** -> add `VPS_DEPLOY_ENABLED` = `true`
   - **Secrets** -> add:
     - `VPS_HOST` — VPS IP or hostname
     - `VPS_USER` — SSH user (in the `docker` group)
     - `VPS_SSH_KEY` — private SSH key authorized on the VPS
     - `VPS_PORT` *(optional)* — SSH port (defaults to `22`)
     - `VPS_APP_DIR` *(optional)* — clone path on the VPS (defaults to `/opt/sharansuri`)
     - `VPS_SSH_KNOWN_HOSTS` *(optional, recommended)* — output of `ssh-keyscan -H <vps-host>` to pin the host key
2. Push to `main` (or trigger the workflow manually via **Actions -> CI & VPS Deploy -> Run workflow**).

---

## 4. Operations & Troubleshooting

- **View live logs:** `docker compose logs -f`
- **Check container status & health:** `docker compose ps`
- **Restart without rebuilding:** `docker compose restart`
- **Rollback to an earlier commit:**
  ```bash
  cd /opt/sharansuri
  git checkout <commit-sha>
  ./deploy/deploy.sh --no-pull
  ```
- **Nginx logs:** `/var/log/nginx/access.log` and `/var/log/nginx/error.log`
- **Local production test (without Docker):**
  ```bash
  npm run build
  HOSTNAME=127.0.0.1 PORT=3000 npm run start
  ```
