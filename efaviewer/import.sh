#!/usr/bin/env bash
# Pull the latest backup from an explicitly configured SSH host.
set -euo pipefail
: "${EFA_HOST:?Set EFA_HOST to an SSH destination, or run import-local.sh for local backups}"
here=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT

# Send the directory as data, not as part of the remote shell command.
printf '%s\n' "${EFA_BACKUPS:-backups}" | ssh -T -- "$EFA_HOST" '
    set -eu
    export LC_ALL=C
    IFS= read -r backups
    archive=
    for file in "$backups"/efaBackup*.zip; do
        if [ -f "$file" ]; then archive=$file; fi
    done
    [ -n "$archive" ] || { echo "No efaBackup*.zip in $backups" >&2; exit 1; }
    cat < "$archive"
' > "$tmp/latest.zip"

"$here/import-local.sh" "$tmp/latest.zip"
