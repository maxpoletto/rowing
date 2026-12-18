# Publishing Rowing on maxp.net

Run `make build` for a standalone copy in `build/rowing/`. The Makefile
lists the public assets explicitly. The club logbook and its data have a
separate deployment. Rebuild the tracked interval finder bundle in
`fastest-interval/` if its JavaScript dependencies change.

With sibling `www-maxpdotnet` and `system` checkouts, run `make preview`
and open <http://127.0.0.1:8000/rowing/>. For the entire site, run
`make site` here, then `make preview` in `../www-maxpdotnet`.

1. Run `make deploy-staging` and check <https://stage.maxp.net/rowing/>.
2. Use `make deploy-status` to confirm the release. If the shared assets
   under `/includes/` changed, promote the main site before promoting Rowing.
3. Run `make deploy-prod` to promote the staged build to <https://maxp.net/rowing/>.
   Use `make rollback` to swap production with the previous release.

See the main site README for the initial Apache setup. Releases live in
`/var/www/rowing`. The publisher keeps staging, production and the
previous production release and prunes unused releases automatically.
