.PHONY: fmt lint typecheck test build package check

fmt:
	pnpm exec biome format --write .

lint:
	pnpm exec biome lint .

typecheck:
	pnpm exec tsc --noEmit && pnpm exec tsc -p tsconfig.node.json --noEmit

test:
	pnpm exec vitest run

build:
	pnpm run build

package: check
	@VERSION=$$(node -p "require('./package.json').version") && \
	rm -f "imtw-v$$VERSION.zip" && \
	(cd dist && zip -r -X "../imtw-v$$VERSION.zip" . -x '*.DS_Store') && \
	echo "Created imtw-v$$VERSION.zip"

check:
	pnpm exec biome ci . && $(MAKE) typecheck test build
