#!/usr/bin/env bash
set -euo pipefail

# One-command HTTPS cutover for sharansuri.in + www.sharansuri.in
# Run after DNS A record points to 82.41.67.33 and stale GitHub Pages AAAA records are removed:
#   sudo /opt/sharansuri/deploy/enable-https.sh

EXPECTED_IP="82.41.67.33"

if [ "${EUID:-$(id -u)}" -ne 0 ]; then
  echo "Run with sudo: sudo $0" >&2
  exit 1
fi

echo "==> Checking DNS for sharansuri.in and www.sharansuri.in..."
if command -v dig >/dev/null 2>&1; then
  A_APEX="$(dig +short @1.1.1.1 A sharansuri.in | tr '\n' ' ' | xargs || true)"
  AAAA_APEX="$(dig +short @1.1.1.1 AAAA sharansuri.in | tr '\n' ' ' | xargs || true)"
  A_WWW="$(dig +short @1.1.1.1 A www.sharansuri.in | tail -n 1 | xargs || true)"
else
  A_APEX="$(getent ahostsv4 sharansuri.in | awk '{print $1}' | sort -u | tr '\n' ' ' | xargs || true)"
  AAAA_APEX="$(getent ahostsv6 sharansuri.in | awk '{print $1}' | sort -u | tr '\n' ' ' | xargs || true)"
  A_WWW="$(getent ahostsv4 www.sharansuri.in | awk '{print $1}' | sort -u | tr '\n' ' ' | xargs || true)"
fi

echo "    sharansuri.in A:     ${A_APEX:-<none>}"
echo "    sharansuri.in AAAA:  ${AAAA_APEX:-<none>}"
echo "    www.sharansuri.in A: ${A_WWW:-<none>}"

if [ "$A_APEX" != "$EXPECTED_IP" ]; then
  echo "ERROR: sharansuri.in A record must be ${EXPECTED_IP} before issuing TLS." >&2
  exit 1
fi

if [ -n "$AAAA_APEX" ]; then
  echo "ERROR: Stale AAAA records still exist on sharansuri.in (${AAAA_APEX}). Delete them first so Let's Encrypt hits IPv4." >&2
  exit 1
fi

if [ "$A_WWW" != "$EXPECTED_IP" ]; then
  echo "ERROR: www.sharansuri.in must resolve to ${EXPECTED_IP}." >&2
  exit 1
fi

echo "==> Issuing Let's Encrypt certificate via webroot (/var/www/certbot)..."
certbot certonly --webroot \
  -w /var/www/certbot \
  -d sharansuri.in \
  -d www.sharansuri.in \
  --non-interactive \
  --agree-tos \
  --deploy-hook "systemctl reload nginx"

echo "==> Enabling canonical HTTPS Nginx configuration..."
ln -sf /etc/nginx/sites-available/sharansuri.in.https.conf /etc/nginx/sites-enabled/sharansuri.in
nginx -t
systemctl reload nginx

echo "==> Verifying live HTTPS endpoints..."
curl -fsSI https://sharansuri.in/api/health
curl -fsSI https://www.sharansuri.in/ | grep -iE '^(HTTP/|location:)' || true
echo "==> Done! https://sharansuri.in is live with TLS."
