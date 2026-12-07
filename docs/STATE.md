# imtw — Состояние сессии

- **Текущая веха:** Расширение поддержки платформ (`kick.com`, `w.tv`, `vkvideo.ru`, `live.vkvideo.ru`, `youtube.com` live chat) с браузерными E2E-тестами в Helium
- **Последний проверенный коммит:** `fa9e818` (следующий коммит — поддержка чата YouTube Live)
- **Базовая проверка (`make check` + `make e2e`):** green

## Активные задачи

- [x] Добавить поддержку `kick.com` (live/popout/VOD чат) с unit- и E2E-тестами в Helium
- [x] Добавить поддержку `w.tv` с unit- и E2E-тестами в Helium
- [x] Добавить поддержку `vkvideo.ru` с unit- и E2E-тестами в Helium
- [x] Добавить поддержку `live.vkvideo.ru` с unit- и E2E-тестами в Helium
- [x] Добавить поддержку чата YouTube Live (`youtube.com/live_chat*`) с unit- и E2E-тестами в Helium

## Следующий шаг

Загрузить папку `dist/` через `chrome://extensions` (Режим разработчика -> Загрузить распакованное расширение) в Helium и протестировать на трансляции Twitch.

## Известные ограничения / Открытые вопросы

- Потребуется ли резолвинг непрямых страниц картинок (например `imgur.com/abc` или `prnt.sc/xyz`), для которых нужен фоновый fetch?
