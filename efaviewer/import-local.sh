#!/usr/bin/env bash
# Import one ZIP, or the last timestamped EFA backup in EFA_BACKUPS.
set -euo pipefail
export LC_ALL=C
shopt -s nullglob

here=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
outdir=${EFA_OUTDIR:-${EFA_WEBROOT:-$here/app}/data}
case $# in
    0)
        backups=${EFA_BACKUPS:-$HOME/backups}
        archive=
        for file in "$backups"/efaBackup*.zip; do
            if [[ -f $file ]]; then archive=$file; fi
        done
        [[ -n $archive ]] || { echo "No efaBackup*.zip in $backups" >&2; exit 1; }
        ;;
    1) archive=$1 ;;
    *) echo "Usage: $0 [backup.zip]" >&2; exit 2 ;;
esac

tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
unzip -q "$archive" -d "$tmp"

# Choose by exact directory name. Never mix clubs in a shared backup.
projects=()
for boats in "$tmp"/data/*/boats.efa2boats; do
    project=${boats%/*}
    if [[ -z ${EFA_CLUB:-} || ${project##*/} == "$EFA_CLUB" ]]; then
        projects+=("$project")
    fi
done
case ${#projects[@]} in
    0) echo "No EFA project found under data/${EFA_CLUB:-*} in $archive" >&2; exit 1 ;;
    1) data=${projects[0]} ;;
    *) echo "Multiple EFA projects in $archive. Set EFA_CLUB to one of:" >&2
       printf '  %s\n' "${projects[@]##*/}" >&2
       exit 1 ;;
esac

mkdir -p "$outdir"
outdir=$(cd "$outdir" && pwd)
cd "$data"
python3 "$here/bin/efa_importer.py" --max-distance 500 \
    --boats boats.efa2boats \
    --persons persons.efa2persons \
    --destinations destinations.efa2destinations \
    --logbooks '*.efa2logbook' \
    --output "$outdir"
gunzip -kf "$outdir"/{boats,persons,destinations,logbooks}.json.gz
