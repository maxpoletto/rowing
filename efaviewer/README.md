# EFA Viewer

Browse a rowing club’s EFA (Elektronisches Fahrtenbuch) logbook, see who
is on the water and compare statistics by boat, rower or month. The viewer
is a static site. A separate importer converts an EFA backup to JSON.

## Try it locally

Run these commands in `efaviewer/` with Make, npm, Bash, Python 3,
`unzip` and `gunzip` installed. Use a backup you trust.

```sh
make install
./import-local.sh "/path/to/backup.zip"
make preview
```

Open <http://127.0.0.1:8000/>. Use `make preview PORT=8080` to change
the port. The preview listens on loopback only.

## Optional club logo

Pass an image file to `make install` to show your club logo in the header.

```sh
make install EFA_LOGO="/path/to/club logo.png"
```

Use a PNG, JPEG, WebP or SVG, ideally **about 160 × 130 pixels**.
The viewer preserves the image’s proportions and scales it down on narrow
screens. Repeat the option when updating, or omit it to remove the logo.

## Install on a server

Choose a directory for the viewer and a separate directory for incoming
backups. For example, to serve the viewer from an existing web server,
run the following as the account that will refresh the logbook.

```sh
export EFA_WEBROOT="$HOME/web/viewer"
export EFA_BACKUPS="$HOME/backups"
make install
./import-local.sh
```

Point the desired URL, such as `/viewer/`, at the viewer directory.
The browser uses relative URLs. Keep the backups outside the web root.
**Restrict access to the whole viewer, including `data/`.** The JSON
contains members’ names and trip details. The app has no login of its own.

Run `make install` again with the same `EFA_WEBROOT` to update the static
files. The installer embeds the optional logo in `club.css` and leaves
existing logbook data alone.

For scheduled imports, set the same variables in the importing account’s
crontab and use the absolute path to `import-local.sh`. This example runs daily at 06:15.

```cron
EFA_WEBROOT=/path/to/viewer
EFA_BACKUPS=/path/to/backups
15 6 * * * /path/to/rowing/efaviewer/import-local.sh
```

## Choose a backup

- `./import-local.sh FILE.zip` imports a specific local archive.
- `./import-local.sh` reads the last `efaBackup*.zip` in filename order
  from `EFA_BACKUPS`, which defaults to `$HOME/backups`.
- `EFA_HOST=user@host ./import.sh` pulls the last matching archive over
  SSH and imports it locally. Use an SSH alias or `user@host`. Here
  `EFA_BACKUPS` names a **remote** directory, by default `backups` under
  the remote account’s home. The remote host only needs a POSIX shell
  and `cat`.

Filename order assumes timestamps sort from oldest to newest. Imports
expect `data/<project>/` in the ZIP with `boats.efa2boats`,
`persons.efa2persons`, `destinations.efa2destinations` and one or more
`*.efa2logbook` files. The importer detects a single project. If the ZIP
contains several, choose one by its exact directory name.

```sh
EFA_CLUB="Lake Club" ./import-local.sh backup.zip
EFA_HOST=club-server EFA_BACKUPS="/archive/rowing logs" EFA_CLUB="Lake Club" ./import.sh
```

Both commands write plain and gzipped JSON to `$EFA_WEBROOT/data`.
The default web root is `app/` next to the scripts. Set `EFA_OUTDIR` to
override just the data directory, and serve it at `data/` under the
viewer URL. Use absolute paths for scheduled jobs.

## Development

- `app/` contains the HTML, CSS and JavaScript. Installation uses
  `npm ci` for `@maxpoletto/sortable-table`. The browser loads noUiSlider,
  Chart.js and the date adapter from jsDelivr.
- `bin/efa_importer.py` reads extracted XML files and writes the four
  compressed JSON files. The import scripts also produce plain JSON for
  static servers. `bin/efa_viewer.py` inspects XML from the command line.
  Both use Python’s standard library.
- The app stores table rows as arrays. Column constants are at the top
  of `app.js`. Boat IDs include a variant suffix such as `-v1`. Former
  entities referenced by name get synthetic IDs such as `former-000001`.
  EFA dates use `DD.MM.YYYY`.
- Run `make test` to exercise the importer with synthetic backups and a
  local stand-in for SSH. It needs neither club data nor network access.
