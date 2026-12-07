.PHONY: fmt lint typecheck test e2e e2e-firefox build build-firefox package package-firefox crx check

fmt:
	pnpm exec biome format --write .

lint:
	pnpm exec biome lint .

typecheck:
	pnpm exec tsc --noEmit && pnpm exec tsc -p tsconfig.node.json --noEmit && pnpm exec tsc -p tsconfig.e2e.json --noEmit

test:
	pnpm exec vitest run

e2e: build
	pnpm exec vitest run --config vitest.e2e.config.ts

e2e-firefox: build-firefox
	pnpm exec vitest run --config vitest.e2e.config.ts tests/e2e/firefox.e2e.ts

build:
	pnpm run build

build-firefox:
	pnpm run build:firefox

package: check
	@VERSION=$$(node -p "require('./package.json').version") && \
	rm -f "imtw-v$$VERSION.zip" && \
	(cd dist && zip -r -X "../imtw-v$$VERSION.zip" . -x '*.DS_Store') && \
	echo "Created imtw-v$$VERSION.zip"

package-firefox: check build-firefox
	@VERSION=$$(node -p "require('./package.json').version") && \
	rm -f "imtw-firefox-v$$VERSION.zip" && \
	(cd dist-firefox && zip -r -X "../imtw-firefox-v$$VERSION.zip" . -x '*.DS_Store') && \
	echo "Created imtw-firefox-v$$VERSION.zip"

crx: check
	@VERSION=$$(node -p "require('./package.json').version") && \
	KEY_ARG=""; \
	if [ -f "imtw.pem" ]; then KEY_ARG="--pack-extension-key=$(CURDIR)/imtw.pem"; fi; \
	"/Applications/Helium.app/Contents/MacOS/Helium" --pack-extension="$(CURDIR)/dist" $$KEY_ARG --no-message-box && \
	mv dist.crx "imtw-v$$VERSION.crx" && \
	if [ -f dist.pem ]; then mv dist.pem imtw.pem; fi && \
	echo "Created imtw-v$$VERSION.crx"

check:
	pnpm exec biome ci . && $(MAKE) typecheck test build
