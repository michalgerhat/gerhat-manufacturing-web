#!/usr/bin/env bash
# Nightly backup on the VPS (cron, set up by bootstrap.sh): both databases, plus local uploads
# while R2 isn't used. Keeps 14 days in /opt/gerhat/backups and, when BACKUP_R2_* is set in .env,
# copies each night's files to a private R2 bucket (expire old ones there with a lifecycle rule).
# Restore: see infra/README.md.
set -euo pipefail
cd "$(dirname "$0")"

# shellcheck disable=SC1091
set -a && . ./.env && set +a

stamp="$(date -u +%Y-%m-%dT%H%M%SZ)"
dir="backups/$stamp"
mkdir -p "$dir"
chmod 700 backups

# deploy.sh writes it; it may not exist yet before the first deploy.
touch versions.env

compose() {
	docker compose -f docker-compose.prod.yml --env-file .env --env-file versions.env "$@"
}

compose exec -T postgres pg_dump -U gerhat -Fc gerhat_cms >"$dir/gerhat_cms.dump"
compose exec -T postgres pg_dump -U gerhat -Fc umami >"$dir/umami.dump"

if [ -z "${R2_BUCKET:-}" ]; then
	compose exec -T cms tar -C /app/public -czf - uploads >"$dir/uploads.tar.gz"
fi

find backups -mindepth 1 -maxdepth 1 -type d -mtime +14 -exec rm -rf {} +

if [ -n "${BACKUP_R2_BUCKET:-}" ]; then
	docker run --rm -v "$PWD/$dir:/backup:ro" \
		-e RCLONE_CONFIG_R2_TYPE=s3 \
		-e RCLONE_CONFIG_R2_PROVIDER=Cloudflare \
		-e RCLONE_CONFIG_R2_ACCESS_KEY_ID="$BACKUP_R2_ACCESS_KEY_ID" \
		-e RCLONE_CONFIG_R2_SECRET_ACCESS_KEY="$BACKUP_R2_SECRET_ACCESS_KEY" \
		-e RCLONE_CONFIG_R2_ENDPOINT="https://$R2_ACCOUNT_ID.r2.cloudflarestorage.com" \
		-e RCLONE_CONFIG_R2_NO_CHECK_BUCKET=true \
		rclone/rclone:1.76.0 copy /backup "r2:$BACKUP_R2_BUCKET/$stamp" --quiet
fi

echo "Backup $stamp done"
