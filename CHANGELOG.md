# История изменений (Changelog)

Все заметные изменения проекта документируются в этом файле.

Формат основан на [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
проект следует [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- Оптимизация потребления ресурсов: узкий `MutationObserver` только на контейнер чата с RAF-батчинг очередью и переподключением при SPA-переходах, ранний выход в парсере, лимит 4 превью на сообщение (`MAX_PREVIEWS_PER_MESSAGE`), CSS `contain: layout style`, очистка слушателей лайтбокса и строгий `object-fit: contain` для сохранения пропорций.
- Скрытие исходного текста/ссылки на изображение за компактной кнопкой «Показать ссылку» с раскрытием по клику (`hideLinks`, с автоматическим восстановлением при ошибке загрузки картинки).
- Выравнивание превью по ширине чата (`fitChatWidth`, включено по умолчанию) и кнопка «Открыть оригинал» в лайтбоксе.
- Базовый скелет MV3-расширения `imtw` для браузера Helium (Chromium): парсер `https:`-ссылок на изображения (`src/core/url-parser.ts`), настройки (`src/core/settings.ts`, `src/shared/storage.ts`), наблюдатель чата Twitch и рендерер превью с лайтбоксом (`src/content/`), popup-настройки (`src/popup/`).
- Конфигурация Biome, строгого TypeScript, Vitest + jsdom, двухпроходная сборка Vite в `dist/` и единый `Makefile` (`make check`).
- Control plane документации (`AGENTS.md`, `docs/SPEC.md`, `docs/ARCHITECTURE.md`, ADR-0001, `docs/STATE.md`, `docs/knowledge/*`) и локальные скиллы `.agents/skills/`.
