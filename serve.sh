#!/bin/sh

PORT="${1:-4173}"

exec python3 -m http.server "$PORT" --directory "$(dirname "$0")"
