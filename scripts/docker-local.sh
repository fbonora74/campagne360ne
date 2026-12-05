#!/bin/sh
set -eu

if [ "${1:-}" = create ] || [ "${1:-}" = run ]; then
  operation="$1"
  shift
  previous=""
  for argument do
    case "$previous:$argument" in
      --name:supabase_auth_*)
        set -- --log-driver none -e GOTRUE_AUDIT_LOG_DISABLE_POSTGRES=true "$@"
        break
        ;;
    esac
    previous="$argument"
  done
  set -- "$operation" "$@"
fi

exec "$CAMPAGNE_DOCKER_EXE" "$@"
