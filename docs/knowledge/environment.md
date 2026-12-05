# Окружение и сборка

## Ключевые факты

- Целевой браузер: **Helium** (форк Chromium); загрузка для разработки — через `chrome://extensions` -> Режим разработчика -> указать директорию `dist/`.
- Стек: Node `26.14.0`, `pnpm` `12.10.1`, TypeScript `7.0.2`, Biome `2.6.10`, Vite `8.4.1`, Vitest `5.1.2` + `jsdom` `31.0.1`.
- Сборка состоит из двух проходов: `vite build` (popup + копирование `public/`) и `vite build --config vite.content.config.ts` (IIFE-бандл `dist/content.js`).

## Неочевидные правила

- `pnpm-workspace.yaml` содержит `minimumReleaseAgeExclude` для `@types/chrome@0.3.10` (добавлено политикой supply-chain в `pnpm`).
- `tsconfig.json` включает `noUncheckedIndexedAccess` и `exactOptionalPropertyTypes` — доступ к полям по индексу всегда требует проверки на `undefined`.
