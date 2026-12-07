# Chrome Web Store — Listing Assets for `imtw` (`v0.3.0`)

## 1. Files to Upload in Developer Dashboard

- **Extension package (`.zip`):** run `make package` → `imtw-v0.3.0.zip` (`manifest.json`, `icons/`, `_locales/`, popup, and content assets at archive root).
- **Store icon (128×128):** `public/icons/icon128.png`
- **Screenshots (1280×800, JPEG, no alpha):**
  1. `docs/store/screenshot-1-chat-preview.jpg` — Inline image & MP4 previews in stream chat (Before / After)
  2. `docs/store/screenshot-2-lightbox.jpg` — One-click lightbox viewer & hover link/copy controls
  3. `docs/store/screenshot-3-settings.jpg` — Live popup settings without page reload
  4. `docs/store/screenshot-4-platforms.jpg` — Multi-platform support: Twitch, Kick, YouTube Live, VK Video & w.tv
- **Small promo tile (440×280, optional):** `docs/store/promo-tile-440x280.jpg`

---

## 2. Store Listing Copy (English Primary + Russian)

### Extension Name

`imtw — Stream Chat Image Preview`

### Summary (up to 132 characters)

- **EN (115 chars):** `Renders safe inline image and MP4 previews for direct links in live stream chats, fitted cleanly to the chat column.`
- **RU (120 chars):** `Показывает безопасные превью картинок и MP4 по прямым ссылкам прямо в чате трансляций с выравниванием по ширине чата.`

### Detailed Description (EN)

```text
imtw automatically renders clean inline image and MP4 video previews for direct https:// media links posted in stream chats — fitted neatly to the chat column width while hiding raw URL clutter.

Supported platforms:
• Twitch (Live streams & VOD chat)
• Kick (Live, popout, and VOD chat)
• YouTube Live & Replay chat (including youtube.com/redirect link unwrapping)
• VK Video & VK Video Live
• w.tv

Key features:
• Inline image & MP4 previews: automatically displays direct web images, animated GIFs, muted looping MP4 clips, and Twitter/X media links right below the chat message.
• Fit to chat width: automatically scales previews to the chat width or lets you set custom max width/height (80–800 px).
• Hide raw links: replaces long URLs with compact hover icons in the preview corner to reveal or copy the original link in one click (and restores links automatically if media fails to load).
• One-click lightbox: view any image or MP4 clip with playback controls on top of the stream with an "Open original" button (close by clicking the backdrop or pressing Escape).
• Instant settings: toggle previews, link hiding, chat-width fitting, GIF/MP4 animation, and size limits in real time without reloading the tab.
• Lightweight & memory-safe: caps active previews (4 per message, 40 active in chat) and skips mutation processing in background tabs.
• Privacy-first: https:// only, referrerPolicy="no-referrer" for images, DOM built without innerHTML, and zero telemetry.
```

### Подробное описание (RU — для локализации `ru` в Chrome Web Store)

```text
imtw автоматически отображает аккуратные превью картинок и MP4-видео по прямым https-ссылкам прямо в чате трансляций — выравнивая медиа по ширине колонки чата и скрывая длинные URL.

Поддерживаемые платформы:
• Twitch (прямые трансляции и записи VOD)
• Kick (live-чат, popout-чат и VOD)
• YouTube Live и повторы чата (включая разворачивание ссылок youtube.com/redirect)
• VK Видео и VK Видео Live
• w.tv

Основные возможности:
• Встроенные превью картинок и MP4: автоматически показывает прямые веб-изображения, GIF-анимации, беззвучные зацикленные MP4 и медиассылки X/Twitter прямо под сообщением.
• Выравнивание по ширине чата или настраиваемые лимиты размера (80–800 px).
• Скрытие исходных ссылок с компактными иконками «Показать ссылку» и «Скопировать ссылку» при наведении (и автоматическим восстановлением текста при ошибке загрузки).
• Просмотр в лайтбоксе по клику (для MP4 — с элементами управления воспроизведением и кнопкой «Открыть оригинал»).
• Мгновенные настройки в popup-окне без перезагрузки вкладки, контроль памяти (до 40 активных превью) и загрузка с no-referrer.
```

### What's New in v0.3.0 (Release Notes for Store Update)

- **EN:**
```text
What's new in v0.3.0:
• Added support for additional live stream and VOD chat platforms alongside Twitch, including embedded chat iframes and redirect link unwrapping.
• Updated extension name and listing for multi-platform stream chat support.
• Improved chat container re-attachment when platform layouts toggle or re-mount chat wrappers.
```

- **RU:**
```text
Что нового в v0.3.0:
• Добавлена поддержка новых стриминговых платформ (в дополнение к Twitch Live и VOD), включая встроенные iframe-чаты и разворачивание редирект-ссылок.
• Обновлено название и описание расширения с учётом поддержки нескольких платформ.
• Улучшено переподключение наблюдателя при переключении режимов чата и перемонтировании контейнеров.
```

### Category

`Social & Communication`

---

## 3. Privacy Tab (Permissions Justification)

- **Single purpose description:**
  > Renders inline image and MP4 video previews for direct HTTPS media links inside live stream and VOD chats across supported streaming platforms with user-configurable display settings.

- **`storage` permission justification:**
  > Used exclusively to save and synchronize the user's extension preferences (enabled state, link hiding, chat-width fitting, animation toggle, and max width/height) via `chrome.storage.sync`.

- **Host permissions justification (`twitch.tv`, `kick.com`, `w.tv`, `vkvideo.ru`, `live.vkvideo.ru`, `youtube.com`):**
  > Required to inject the content script and stylesheet into supported streaming chat pages (`twitch.tv`, `kick.com`, `w.tv`, `vkvideo.ru`, `live.vkvideo.ru`, and `youtube.com/live_chat*` including `#chatframe`) to detect direct HTTPS image and MP4 links in chat messages and render inline previews.

- **Data usage certification:**
  - Does **not** collect or transmit any user data.
  - **Privacy Policy URL:** `https://github.com/x429d/imwt/blob/main/docs/PRIVACY.md`

---

## 4. Firefox Add-ons (AMO) Submission

- **Extension package (`.zip`):** run `make package-firefox` → `imtw-firefox-v0.3.0.zip` (built in `dist-firefox/` with `browser_specific_settings.gecko` id `imtw@x429d.github.io`, `strict_min_version: 142.0`, and `data_collection_permissions.required: ["none"]`).
- **Validation:** `pnpm dlx web-ext lint --source-dir dist-firefox` (0 errors, 0 warnings).
- **Source code archive:** because `dist-firefox/` is bundled with Vite, AMO reviewers may request the repository source archive and build instructions (`pnpm install && make build-firefox` on Node 26 / pnpm 12).
- **Screenshots & copy:** reuse `docs/store/screenshot-*.jpg` and the EN/RU descriptions above.
