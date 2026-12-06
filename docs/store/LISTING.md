# Chrome Web Store — Listing Assets for `imtw`

## 1. Files to Upload in Developer Dashboard

- **Extension package (`.zip`):** run `make package` → `imtw-v0.1.0.zip` (`manifest.json` + `icons/` at archive root).
- **Store icon (128×128):** `public/icons/icon128.png`
- **Screenshots (1280×800, JPEG, no alpha):**
  1. `docs/store/screenshot-1-chat-preview.jpg` — Inline image previews in Twitch chat (Before / After)
  2. `docs/store/screenshot-2-lightbox.jpg` — One-click lightbox viewer & hover controls
  3. `docs/store/screenshot-3-settings.jpg` — Live popup settings without page reload
- **Small promo tile (440×280, optional):** `docs/store/promo-tile-440x280.jpg`

---

## 2. Store Listing Copy (English Primary + Russian)

### Extension Name

`imtw — Twitch Chat Image Preview`

### Summary (up to 132 characters)

- **EN (104 chars):** `Renders safe inline image previews for direct links in Twitch chat (Live, VOD, and 7TV) fitted to chat.`
- **RU (98 chars):** `Показывает безопасные превью картинок по прямым ссылкам прямо в чате Twitch — Live, VOD и 7TV.`

### Detailed Description (EN)

```text
imtw automatically renders clean inline image previews for direct https:// image links posted in Twitch chat (including Live streams, VODs, and 7TV chat), fitted neatly to the chat column width.

Key features:
• Inline image previews: automatically displays standard web image formats and Twitter/X media links directly in chat.
• Fit to chat width: automatically scales previews to the chat width or lets you set custom max width/height (80–800 px).
• Hide raw links: replaces long URLs with compact hover icons in the preview corner to reveal or copy the original link in one click.
• One-click lightbox: view any image in full size on top of Twitch with an "Open original" button (close by clicking the backdrop or pressing Escape).
• Instant settings: toggle image previews, link hiding, chat-width fitting, GIF animation, and size limits without reloading the tab.
• Lightweight & memory-safe: caps active previews in fast-moving chats and skips mutation processing in background tabs.
• Privacy-first: https:// only, referrerPolicy="no-referrer", DOM built without innerHTML, and zero telemetry.
```

### Подробное описание (RU — для локализации `ru` в Chrome Web Store)

```text
imtw автоматически отображает превью изображений по прямым https-ссылкам прямо в чате Twitch (включая записи стримов VOD и чат 7TV), выравнивая картинки по ширине чата и убирая длинные URL.

Основные возможности:
• Встроенные превью: автоматически показывает распространённые веб-форматы картинок и медиассылки прямо в чате.
• Выравнивание по ширине чата или настраиваемые лимиты (80–800 px).
• Скрытие исходных ссылок с кнопками «Показать ссылку» и «Скопировать ссылку» при наведении.
• Просмотр в лайтбоксе по клику с кнопкой «Открыть оригинал».
• Настройки без перезагрузки страницы, контроль памяти и загрузка с no-referrer.
```

### Category

`Social & Communication`

---

## 3. Privacy Tab (Permissions Justification)

- **Single purpose description:**
  > Renders inline image previews for direct HTTPS image links inside Twitch chat (`https://www.twitch.tv/*`) with user-configurable display settings.

- **`storage` permission justification:**
  > Used exclusively to save and synchronize the user's extension preferences (enabled state, link hiding, chat-width fitting, animation toggle, and max width/height) via `chrome.storage.sync`.

- **Host permission (`https://www.twitch.tv/*`) justification:**
  > Required to inject the content script and stylesheet into Twitch chat pages (live streams and VODs) to detect direct image URLs in chat messages and render inline previews.

- **Data usage certification:**
  - Does **not** collect or transmit any user data.
  - **Privacy Policy URL:** `https://github.com/x429d/imwt/blob/main/docs/PRIVACY.md`
