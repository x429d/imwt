# Подводные камни (Gotchas)

## MV3 и Vite

- **IIFE для content script:** Если собирать `content` и `popup` в одном запуске Vite, Rollup выносит `shared/storage.ts` в `dist/chunks/*.js` и вставляет `import ...` в `content.js`. Chromium MV3 загружает `content_scripts` как классические скрипты и падает с `SyntaxError: Cannot use import statement outside a module`. Держите `vite.content.config.ts` отдельным IIFE-проходом.
- **CSS и CSP Twitch:** Импорт `.css` внутрь однофайлового IIFE в Vite инлайнит стили через `<style>`, что может блокироваться `style-src` CSP на Twitch. Храните `public/content.css` и подключайте его через `"css": ["content.css"]` в `public/manifest.json` — такие стили применяются браузером в обход CSP страницы.

## DOM чата Twitch и VOD

- На записях стримов (VOD `/videos/*`) Twitch использует отдельный контейнер `.video-chat__message-list-wrapper` / `.video-chat` и сообщения `.vod-message` / `.video-chat__message` / `li` (без `[role="log"]`), причём на странице может быть посторонний `[role="log"]` — поэтому `findChatContainer()` проверяет селекторы строго по приоритету и не использует голый `[role="log"]`.
- Сообщения VOD часто гидратируются в два прохода (сначала строка/автор, затем текст), поэтому `data-imtw-processed="1"` ставится только при наличии найденных картинок, а мутации дочерних узлов проверяют `el.closest(MESSAGE_SELECTOR)`.
- При SPA-переходах (`history.pushState` между стримом и VOD) `popstate` не срабатывает, а родитель чата может отмонтироваться целиком — нужно слушать `window.navigation` (`currententrychange`).
- Кнопка-превью сбрасывает стили через `all: unset`, так как глобальные стили Twitch и 7TV агрессивно стилизуют `<button>`.
