#!/usr/bin/env bash
# One-time setup of a fresh Ubuntu (24.04+, x86_64) VPS. Run as root:
#   sudo bash bootstrap.sh "ssh-ed25519 AAAA… deploy@github-actions" "ssh-ed25519 AAAA… you@laptop"
# Each argument is a public key allowed to log in as the `deploy` user (the GitHub Actions deploy
# key, and yours). Safe to run again. See infra/README.md for the steps before and after.
#
# Before running it, make sure you can log in with a key: it turns password logins off.
set -euo pipefail

if [ "$(id -u)" -ne 0 ]; then
	echo "Run as root (sudo)." >&2
	exit 1
fi
if [ "$#" -eq 0 ]; then
	echo "Pass at least one SSH public key for the deploy user." >&2
	exit 1
fi

APP_DIR=/opt/gerhat
export DEBIAN_FRONTEND=noninteractive

echo "== Packages"
apt-get update -q
apt-get upgrade -yq
apt-get install -yq ca-certificates curl gnupg ufw fail2ban unattended-upgrades

echo "== Docker Engine + compose plugin (Docker's apt repository)"
if ! command -v docker >/dev/null; then
	install -m 0755 -d /etc/apt/keyrings
	curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
	chmod a+r /etc/apt/keyrings/docker.asc
	# shellcheck disable=SC1091
	echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo "$VERSION_CODENAME") stable" \
		>/etc/apt/sources.list.d/docker.list
	apt-get update -q
	apt-get install -yq docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
fi
systemctl enable --now docker

echo "== deploy user"
if ! id deploy >/dev/null 2>&1; then
	adduser --disabled-password --gecos "" deploy
fi
usermod -aG docker deploy
install -d -m 700 -o deploy -g deploy /home/deploy/.ssh
printf '%s\n' "$@" >/home/deploy/.ssh/authorized_keys
chown deploy:deploy /home/deploy/.ssh/authorized_keys
chmod 600 /home/deploy/.ssh/authorized_keys

echo "== App directory $APP_DIR"
install -d -m 750 -o deploy -g deploy "$APP_DIR" "$APP_DIR/certs" "$APP_DIR/backups"

echo "== SSH: keys only"
# Root keeps key-only login for system maintenance: `deploy` deliberately has no sudo.
cat >/etc/ssh/sshd_config.d/60-gerhat.conf <<'EOF'
PasswordAuthentication no
KbdInteractiveAuthentication no
PermitRootLogin prohibit-password
EOF
sshd -t
systemctl reload ssh

echo "== Firewall: SSH, HTTP, HTTPS"
# Docker publishes Caddy's 80/443 itself; Postgres and the apps publish no ports at all.
ufw default deny incoming
ufw default allow outgoing
ufw allow OpenSSH
ufw allow 80/tcp
ufw allow 443/tcp
ufw allow 443/udp
ufw --force enable

echo "== Automatic security updates, fail2ban"
dpkg-reconfigure -f noninteractive unattended-upgrades
systemctl enable --now fail2ban

echo "== 2 GB swap"
if ! swapon --show | grep -q /swapfile; then
	fallocate -l 2G /swapfile
	chmod 600 /swapfile
	mkswap /swapfile
	swapon /swapfile
	grep -q '^/swapfile' /etc/fstab || echo '/swapfile none swap sw 0 0' >>/etc/fstab
fi

echo "== Nightly backup at 03:15 UTC"
cat >/etc/cron.d/gerhat-backup <<EOF
15 3 * * * deploy $APP_DIR/backup.sh >>$APP_DIR/backups/backup.log 2>&1
EOF

echo
echo "Done. Next (infra/README.md): put .env and the origin certificate in $APP_DIR, then deploy."
