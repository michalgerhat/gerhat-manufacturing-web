#!/usr/bin/env bash
# Deploys one service's image on the VPS and rolls back if it doesn't become healthy.
# Called by the deploy workflows after they copy infra/ to /opt/gerhat:
#   ./deploy.sh web <image-tag>      ./deploy.sh cms <image-tag>
# Also applies any change to the compose file or the Caddyfile.
set -euo pipefail
cd "$(dirname "$0")"

service="${1:?usage: deploy.sh web|cms <tag>}"
tag="${2:?usage: deploy.sh web|cms <tag>}"
case "$service" in
	web | cms) ;;
	*) echo "Unknown service: $service" >&2 && exit 2 ;;
esac
var="$(echo "$service" | tr '[:lower:]' '[:upper:]')_TAG"

# One deploy at a time: the web and CMS workflows can run together.
exec 9>.deploy.lock
flock 9

touch versions.env
previous="$(grep "^$var=" versions.env | cut -d= -f2- || true)"

set_tag() {
	{ grep -v "^$var=" versions.env || true; } >versions.env.tmp
	echo "$var=$1" >>versions.env.tmp
	mv versions.env.tmp versions.env
}

compose() {
	docker compose -f docker-compose.prod.yml --env-file .env --env-file versions.env "$@"
}

# Waits up to 3 minutes for the container's Docker health check.
wait_healthy() {
	local id status
	for _ in $(seq 1 60); do
		id="$(compose ps -q "$service")"
		status="$(docker inspect -f '{{.State.Health.Status}}' "$id" 2>/dev/null || echo missing)"
		[ "$status" = healthy ] && return 0
		sleep 3
	done
	echo "$service is $status" >&2
	return 1
}

echo "Deploying $service $tag (was ${previous:-none})"
# Pull before recording the tag, so a failed pull leaves everything as it was.
# (A variable in the environment wins over the same one in an --env-file.)
env "$var=$tag" docker compose -f docker-compose.prod.yml --env-file .env --env-file versions.env \
	pull --quiet "$service"
set_tag "$tag"
compose up -d --remove-orphans
compose exec -T caddy caddy reload --config /etc/caddy/Caddyfile

if wait_healthy; then
	echo "$service $tag is healthy"
	docker image prune -f >/dev/null
	exit 0
fi

compose logs --tail 80 "$service" >&2
if [ -n "$previous" ]; then
	echo "Rolling back $service to $previous" >&2
	set_tag "$previous"
	compose up -d "$service"
	wait_healthy || echo "Rollback of $service is not healthy either" >&2
fi
exit 1
