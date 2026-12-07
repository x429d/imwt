# imtw — Состояние сессии

- **Текущая веха:** Подготовка релиза `v0.3.0` для Chrome Web Store и Firefox Add-ons (AMO)
- **Последний проверенный коммит:** `2e3086c`
- **Базовая проверка (`make check` + `make e2e`):** green

## Активные задачи

- [x] Добавить поддержку `kick.com`, `w.tv`, `vkvideo.ru`, `live.vkvideo.ru`, `youtube.com` live chat с unit- и E2E-тестами в Helium
- [x] Обновить название и описание расширения (мультиплатформенность, обновлённый брендинг) и версию `0.3.0`
- [x] Перерисовать скриншоты и промо-плитку в `docs/store/` и собрать `imtw-v0.3.0.zip`
- [x] Добавить сборку и валидацию MV3-пакета для Firefox (`make package-firefox` → `imtw-firefox-v0.3.0.zip`)

## Следующий шаг

Загрузить `imtw-v0.3.0.zip` в Chrome Web Store Developer Dashboard и `imtw-firefox-v0.3.0.zip` в Firefox Add-ons (AMO) Developer Hub.

## Известные ограничения / Открытые вопросы

- Потребуется ли резолвинг непрямых страниц картинок (например `imgur.com/abc` или `prnt.sc/xyz`), для которых нужен фоновый fetch?
