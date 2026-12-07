# Подводные камни (Gotchas)

## MV3 и Vite

- **IIFE для content script:** Если собирать `content` и `popup` в одном запуске Vite, Rollup выносит `shared/storage.ts` в `dist/chunks/*.js` и вставляет `import ...` в `content.js`. Chromium MV3 загружает `content_scripts` как классические скрипты и падает с `SyntaxError: Cannot use import statement outside a module`. Держите `vite.content.config.ts` отдельным IIFE-проходом.
- **CSS и CSP Twitch:** Импорт `.css` внутрь однофайлового IIFE в Vite инлайнит стили через `<style>`, что может блокироваться `style-src` CSP на Twitch. Храните `public/content.css` и подключайте его через `"css": ["content.css"]` в `public/manifest.json` — такие стили применяются браузером в обход CSP страницы.

## DOM чата Twitch и VOD

- На записях стримов (VOD `/videos/*`) Twitch использует отдельный контейнер `.video-chat__message-list-wrapper` / `.video-chat` и сообщения `.vod-message` / `.video-chat__message` / `li` (без `[role="log"]`), причём на странице может быть посторонний `[role="log"]` — поэтому `findChatContainer()` проверяет селекторы строго по приоритету и не использует голый `[role="log"]`.
- Сообщения VOD часто гидратируются в два прохода (сначала строка/автор, затем текст), поэтому `data-imtw-processed="1"` ставится только при наличии найденных картинок, а мутации дочерних узлов проверяют `el.closest(MESSAGE_SELECTOR)`.
- При SPA-переходах (`history.pushState` между стримом и VOD) `popstate` не срабатывает, а родитель чата может отмонтироваться целиком — нужно слушать `window.navigation` (`currententrychange`).
- Кнопка-превью сбрасывает стили через `all: unset`, так как глобальные стили Twitch и 7TV агрессивно стилизуют `<button>`.
- **`run_at: "document_start"` + `whenBodyReady`:** На стриминг-страницах (`live.vkvideo.ru`, `vkvideo.ru`) чат рендерится ещё при `document.readyState === "loading"` / `"interactive"` задолго до `document_idle`; инъекция на `document_start` с ожиданием `document.body` позволяет подключаться сразу.

## Платформы Kick, w.tv и VK Video

- **Kick (`kick.com`):** Виртуализатор `#chatroom-messages` отслеживает высоту `[data-index] > div` через `ResizeObserver` и сам пересчитывает `translateY`; встраивайте превью внутрь `[data-index] > div`.
- **w.tv (`w.tv`):** При пустом чате рендерится `chat-empty-state`, а `[data-chat-scroll-container]` монтируется только с первым сообщением; сообщения используют горизонтальный flex-ряд (`chat-message-container`), поэтому превью добавляется внутрь `[data-testid^="message-"]`.
- **VK Видео (`vkvideo.ru` / `live.vkvideo.ru`):** Закреплённые сообщения (`#chatPinned`) лежат внутри `[data-test-id="chatContainer"]`, но не имеют `[data-test-id="ChatMessage:root"]`; выбирайте только `[data-test-id="ChatMessage:root"]` / `[data-role="messageContainer"]`.
- **YouTube Live (`youtube.com/live_chat*`):** Чат на `/watch` и `/live` рендерится в `<iframe>` `#chatframe` (`/live_chat` или `/live_chat_replay`), поэтому нужен отдельный `content_scripts` блок с `"all_frames": true`. Внешние ссылки оборачиваются в `youtube.com/redirect?...&q=...`, а `yt-live-chat-text-message-renderer` использует `display: flex; flex-wrap: nowrap`, поэтому при наличии превью требуется `flex-wrap: wrap` и `#content { flex: 1 1 0%; min-width: 0; }`.
- **Отслеживание отмонтирования:** `observeAncestorRemovals` вешает `childList: true, subtree: false` на цепочку предков до `document.body`, чтобы ловить скрытие/переключение чата (desktop/mobile на `w.tv`, `StreamChatToggler` на VK) без наблюдения за поддеревом `body`.
