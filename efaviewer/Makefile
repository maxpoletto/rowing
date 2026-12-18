EFA_WEBROOT ?= app
PORT ?= 8000
export EFA_WEBROOT EFA_LOGO

.PHONY: install preview test

# Install only the static viewer. Existing logbook data belongs to the importer.
install:
	@test -n "$$EFA_WEBROOT" || { echo "Set EFA_WEBROOT to the viewer directory" >&2; exit 1; }
	npm ci --prefix app --ignore-scripts --no-audit --no-fund
	python3 bin/install.py

preview:
	python3 -m http.server --bind 127.0.0.1 --directory "$$EFA_WEBROOT" "$(PORT)"

test:
	./test/test_import_local.sh
