.PHONY: fmt lint typecheck test build check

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

check:
	pnpm exec biome ci . && $(MAKE) typecheck test build
