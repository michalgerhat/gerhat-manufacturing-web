#!/usr/bin/env bash
# Deploys one service's image on the VPS and rolls back if it doesn't come up healthy.
# Called by the deploy workflows after they copy infra/ to /opt/gerhat:
#   echo "<github-user> <token>" | ./deploy.sh web <image-tag>
# GHCR credentials on stdin are optional and used for this run only (in a temporary Docker
# config, so parallel deploys can't log each other out). By hand, on the VPS, any tag that the
# service's deploy workflow built (see the GHCR package versions) works: ./deploy.sh web <sha>
# Also starts Caddy, Postgres and Umami and applies changes to the compose file or the Caddyfile.
set -euo pipefail
cd "$(dirname "$0")"

service="${1:?usage: deploy.sh web|cms <tag>}"
tag="${2:?usage: deploy.sh web|cms <tag>}"
case "$service" in
	web | cms) ;;
	*) echo "Unknown service: $service" >&2 && exit 2 ;;
esac
var="$(echo "$service" | tr '[:lower:]' '[:upper:]')_TAG"

if [ ! -t 0 ] && read -r ghcr_user ghcr_token && [ -n "${ghcr_token:-}" ]; then
	DOCKER_CONFIG="$(mktemp -d)"
	export DOCKER_CONFIG
	trap 'rm -rf "$DOCKER_CONFIG"' EXIT
	printf '%s' "$ghcr_token" | docker login ghcr.io -u "$ghcr_user" --password-stdin >/dev/null
fi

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

# The other app's image may not exist yet (first deploy), so only this one is started.
start() {
	compose up -d --remove-orphans caddy postgres umami "$service"
}

# Waits up to 3 minutes for the container's Docker health check.
wait_healthy() {
	local id status=missing
	for _ in $(seq 1 60); do
		id="$(compose ps -q "$service")"
		status="$(docker inspect -f '{{.State.Health.Status}}' "$id" 2>/dev/null || echo missing)"
		[ "$status" = healthy ] && return 0
		sleep 3
	done
	echo "$service is $status" >&2
	return 1
}

# Removes this service's images other than the running one and the previous (rollback) one.
prune_images() {
	local image repo
	image="$(docker inspect -f '{{.Config.Image}}' "$(compose ps -q "$service")")"
	repo="${image%:*}"
	docker image ls "$repo" --format '{{.Tag}}' | while read -r old; do
		[ "$old" = "$tag" ] || [ "$old" = "$previous" ] || docker image rm "$repo:$old" >/dev/null || true
	done
	docker image prune -f >/dev/null
}

echo "Deploying $service $tag (was ${previous:-none})"
# Pull before recording the tag, so a failed pull leaves everything as it was.
# (A variable in the environment wins over the same one in an --env-file.)
env "$var=$tag" docker compose -f docker-compose.prod.yml --env-file .env --env-file versions.env \
	pull --quiet "$service"
set_tag "$tag"

if start && compose exec -T caddy caddy reload --config /etc/caddy/Caddyfile && wait_healthy; then
	echo "$service $tag is healthy"
	prune_images
	exit 0
fi

compose logs --tail 80 "$service" >&2 || true
if [ -n "$previous" ]; then
	echo "Rolling back $service to $previous" >&2
	set_tag "$previous"
	start && wait_healthy || echo "Rollback of $service is not healthy either" >&2
fi
exit 1
