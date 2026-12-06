# Chrome Web Store — Материалы для публикации `imtw`

## 1. Файлы для загрузки в Developer Dashboard

- **Пакет расширения (`.zip`):** соберите через `make package` → файл `imtw-v0.1.0.zip` (в корне архива находится `manifest.json` и папка `icons/`).
- **Иконка магазина (128×128):** `public/icons/icon128.png`
- **Скриншоты (1280×800, JPEG, без альфа-канала):**
  1. `docs/store/screenshot-1-chat-preview.jpg` — превью картинок прямо в чате Twitch (до / после)
  2. `docs/store/screenshot-2-lightbox.jpg` — полноразмерный лайтбокс по клику и кнопки управления
  3. `docs/store/screenshot-3-settings.jpg` — popup-настройки без перезагрузки страницы
- **Малая промо-плитка (440×280, опционально):** `docs/store/promo-tile-440x280.jpg`

---

## 2. Store Listing (Тексты карточки)

### Название (Extension name)

`imtw — Twitch Chat Image Preview`

### Краткое описание (Summary, до 132 символов)

- **RU (98 символов):** `Показывает безопасные превью картинок по прямым ссылкам прямо в чате Twitch — Live, VOD и 7TV.`
- **EN (104 символа):** `Renders safe inline image previews for direct links in Twitch chat (Live, VOD, and 7TV) fitted to chat.`

### Подробное описание (Description)

```text
imtw автоматически отображает превью изображений по прямым https-ссылкам прямо в чате Twitch (включая записи стримов VOD и чат 7TV), выравнивая картинки по ширине чата и убирая громоздкие длинные URL.

Основные возможности:
• Встроенные превью: распознаёт прямые ссылки (.png, .jpg, .jpeg, .webp, .gif, .avif и pbs.twimg.com/media).
• По ширине чата: аккуратно вписывает картинки в колонку чата или ограничивает их по вашим размерам (80–800 px).
• Скрытие длинных ссылок: прячет исходный URL под компактной кнопкой-иконкой в углу превью с возможностью раскрыть или скопировать ссылку в 1 клик.
• Лайтбокс по клику: открывает изображение крупным планом поверх страницы с кнопкой «Открыть оригинал» (закрытие по клику на фон или Escape).
• Настройки без перезагрузки: переключатели показа картинок, скрытия ссылок, выравнивания по ширине чата, GIF-анимации и лимитов размеров.
• Лёгкость и контроль памяти: автоочистка старых превью при быстром потоке сообщений и пропуск фоновых вкладок.
• Безопасность: принимаются только https:// ссылки, изображения загружаются с referrerPolicy="no-referrer", DOM создаётся без innerHTML.
```

### Категория (Category)

`Social & Communication` (или `Productivity`)

---

## 3. Privacy Tab (Обоснование разрешений для модерации)

- **Single purpose description:**
  > Renders inline image previews for direct HTTPS image links inside Twitch chat (`https://www.twitch.tv/*`) with user-configurable display settings.

- **`storage` permission justification:**
  > Used exclusively to save and synchronize the user's extension preferences (enabled state, link hiding, chat-width fitting, animation toggle, and max width/height) via `chrome.storage.sync`.

- **Host permission (`https://www.twitch.tv/*`) justification:**
  > Required to inject the content script and stylesheet into Twitch chat pages (live streams and VODs) to detect direct image URLs in chat messages and render inline previews.

- **Data usage certification:**
  - Расширение **не собирает** и **не передаёт** пользовательские данные.
  - **Privacy Policy URL:** `https://github.com/x429d/imwt/blob/main/docs/PRIVACY.md`
