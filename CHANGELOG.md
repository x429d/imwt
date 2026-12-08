# История изменений (Changelog)

Все заметные изменения проекта документируются в этом файле.

Формат основан на [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
проект следует [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.3.0] - 2026-12-08

### Added

- Поддержка и сборка MV3-версии для Firefox (`scripts/build-firefox.ts`, `make build-firefox`, `make package-firefox` → `dist-firefox/` и `imtw-firefox-v0.3.0.zip`) с `browser_specific_settings.gecko`, юнит-тестами (`tests/node/firefox-manifest.test.ts`) и E2E-тестами в реальном Firefox (`make e2e-firefox`).
- Публикация и сборка релизных архивов для обоих браузеров (Chrome и Firefox) в `.github/workflows/release.yml`, ссылки на Chrome Web Store и Firefox Add-ons в `README.md`.

- Поддержка живого чата и повторов чата YouTube Live (`youtube.com/live_chat*` и `live_chat_replay*` в `#chatframe` и popout-окнах) с анвраппингом `youtube.com/redirect?...&q=...`, обновлениями `manifest.json` (`all_frames: true`), `src/content/sites.ts`, `content.css` и браузерным E2E-тестом в Helium.
- Поддержка чата на `live.vkvideo.ru` (стримы и записи) в `manifest.json`, `src/content/sites.ts` и `content.css` с браузерным E2E-тестом в Helium.
- Поддержка чата трансляций на `vkvideo.ru` в `manifest.json`, `src/content/sites.ts` и `content.css` с браузерным E2E-тестом в Helium.
- Поддержка чата на `w.tv` в `manifest.json`, `src/content/sites.ts` и `content.css` с браузерным E2E-тестом в Helium.
- Поддержка чата на `kick.com` (живые трансляции, popout-чат и VOD) в `manifest.json`, `src/content/sites.ts` и `content.css` с браузерным E2E-тестом в Helium.
- Надёжное переподключение наблюдателя при удалении любого родительского wrapper-контейнера чата (`observeAncestorRemovals`).
- Новый скриншот мультиплатформенной поддержки (`docs/store/screenshot-4-platforms.jpg`) и обновлённые скриншоты Chrome Web Store на базе реальных интерфейсов расширения.

### Changed

- Расширение переименовано в `imtw — Stream Chat Image Preview` (`public/_locales/`, `README.md`, `docs/PRIVACY.md`, `docs/store/LISTING.md`, `docs/store/promo-tile-440x280.jpg`) и обновлена версия до `0.3.0`.
- Убраны устаревшие упоминания сторонних чат-плагинов из локализаций, документации, шаблона issue и материалов Chrome Web Store.

## [0.2.0] - 2026-12-07

### Added

- Поддержка прямых `https://` ссылок на изображения `.jfif` в парсере URL.
- Поддержка прямых `https://` видеоссылок `.mp4`: распознавание в `url-parser`, рендер беззвучного зацикленного `<video>`-превью в чате, лайтбокс с элементами управления воспроизведением (`controls`), очистка `video[src]` при вытеснении/закрытии и учёт настройки `allowAnimated`.
- Иконки расширения (`16x16`, `48x48`, `128x128`) в `public/icons/` и `public/manifest.json`.
- Материалы для публикации в Chrome Web Store: скриншоты (`1280x800`), промо-плитка (`440x280`), описание карточки и обоснование разрешений (`docs/store/`), а также политика конфиденциальности (`docs/PRIVACY.md`).
- Документация и шаблоны для open-source: `README.md`, `LICENSE` (MIT), `CONTRIBUTING.md`, `SECURITY.md`, GitHub Actions CI (`.github/workflows/ci.yml`), шаблоны issues и PR.
- Локализация интерфейса `en` (по умолчанию) и `ru` через `chrome.i18n` (`public/_locales/` и `src/shared/i18n.ts`).

## [0.1.0] - 2026-12-06

### Changed

- Убран нативный `title`-тултип при наведении на саму картинку-превью (оставлен только `aria-label`).

### Fixed

- Поддержка чата на записях стримов (VOD `/videos/*`): приоритетный поиск контейнера без захвата постороннего `[role="log"]`, поддержка двухэтапной гидратации сообщений VOD, `flex-wrap: wrap` для `.vod-message`, защита от дублирования при вложенных селекторах и переподключение при SPA-переходах (`navigation.currententrychange`).
- Автодокрутка скролл-контейнера чата до конца при вставке превью и после фактической загрузки картинки (`load`), если пользователь находился у нижней границы чата.

### Added

- Защита от утечек памяти при потоке картинок: глобальный FIFO-лимит `MAX_ACTIVE_PREVIEWS = 40` со сбросом `img[src]` (освобождение декодированных битмапов) и восстановлением ссылок у вытесненных сообщений, пропуск очереди мутаций в фоновой вкладке (`document.hidden` + скан по `visibilitychange`) и ограничение очереди `MAX_PENDING_NODES = 120`.

- Иконки-кнопки в правом верхнем углу превью (появляются при наведении на картинку и остаются видимыми при раскрытой ссылке) для показа скрытого URL и копирования его в буфер обмена.
- Оптимизация потребления ресурсов: узкий `MutationObserver` только на контейнер чата с RAF-батчинг очередью и переподключением при SPA-переходах, ранний выход в парсере, лимит 4 превью на сообщение (`MAX_PREVIEWS_PER_MESSAGE`), CSS `contain: layout style`, очистка слушателей лайтбокса и строгий `object-fit: contain` для сохранения пропорций.
- Скрытие исходного текста/ссылки на изображение за компактной кнопкой «Показать ссылку» с раскрытием по клику (`hideLinks`, с автоматическим восстановлением при ошибке загрузки картинки).
- Выравнивание превью по ширине чата (`fitChatWidth`, включено по умолчанию) и кнопка «Открыть оригинал» в лайтбоксе.
- Базовый скелет MV3-расширения `imtw` для браузера Helium (Chromium): парсер `https:`-ссылок на изображения (`src/core/url-parser.ts`), настройки (`src/core/settings.ts`, `src/shared/storage.ts`), наблюдатель чата Twitch и рендерер превью с лайтбоксом (`src/content/`), popup-настройки (`src/popup/`).
- Конфигурация Biome, строгого TypeScript, Vitest + jsdom, двухпроходная сборка Vite в `dist/` и единый `Makefile` (`make check`, `make package`), а также GitHub Actions workflow для релизов.
- Control plane документации (`AGENTS.md`, `docs/SPEC.md`, `docs/ARCHITECTURE.md`, ADR-0001, `docs/STATE.md`, `docs/knowledge/*`) и локальные скиллы `.agents/skills/`.
