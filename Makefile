SITE ?= ../www-maxpdotnet
PUBLISH ?= ../system/bin/publish-project
PORT ?= 8000

# Only public assets belong in a release. Never copy the whole checkout.
PUBLIC = index.html morning.jpg \
         common/ common/common.css common/common.js common/d3.v7.9.0.min.js \
         pc/ pc/index.html pc/pc-history.csv \
         pde/ pde/index.html pde/pde-history.csv \
         fastest-interval/ fastest-interval/index.html \
         fastest-interval/bundle.js fastest-interval/bundle.js.LICENSE.txt

.PHONY: build site preview deploy-staging deploy-prod deploy-status rollback prune-check prune

build:
	test ! -L build && test ! -L build/rowing
	@for file in $(PUBLIC); do test -e "$$file" && test ! -L "$$file" || { echo "Missing or unsafe $$file" >&2; exit 1; }; done
	mkdir -p build/rowing
	rsync -ac --delete-excluded $(addprefix --include=/,$(PUBLIC)) --exclude='*' ./ build/rowing/

site: build
	python3 "$(SITE)/scripts/integrate-project.py" build rowing

preview: site
	@echo "Open http://127.0.0.1:$(PORT)/rowing/"
	python3 -m http.server --bind 127.0.0.1 --directory build $(PORT)

deploy-staging: site
	"$(PUBLISH)" rowing staging build/rowing

deploy-prod:
	"$(PUBLISH)" rowing promote

deploy-status:
	"$(PUBLISH)" rowing status

rollback prune-check prune:
	"$(PUBLISH)" rowing $@
