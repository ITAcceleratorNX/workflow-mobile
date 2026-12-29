# Deep Links: открытие заявки в приложении

Чтобы ссылки вида `https://app.tmk-workflow.kz?requestId=123` открывались в мобильном приложении (а не в браузере), нужна **двусторонняя верификация** между сайтом и приложением.

## Что уже сделано в приложении (workflow-mobile)

- В **app.json** настроены:
  - **iOS**: `associatedDomains: ["applinks:app.tmk-workflow.kz"]`
  - **Android**: `intentFilters` с `autoVerify: true` для `https://app.tmk-workflow.kz`
- При открытии ссылки приложение парсит `requestId` и открывает экран заявки `/(tabs)/requests/[id]`.

## Что нужно сделать на сайте (app.tmk-workflow.kz / kcell-service-front)

### 1. iOS — Universal Links

На домене **app.tmk-workflow.kz** должен быть доступен файл:

**URL:** `https://workflow-back-zpk4.onrender.com/.well-known/apple-app-site-association`  
(без расширения, Content-Type: `application/json`)

В **kcell-service-front** файл создан:  
`public/.well-known/apple-app-site-association`

**Важно:** замените `TEAM_ID` на ваш **Apple Team ID** (например из Apple Developer → Membership). Итоговая строка: `"appID": "XXXXXXXXXX.com.workflow.kz"`.

После деплоя проверьте: https://branch.io/resources/aasa-validator/ (введите `https://workflow-back-zpk4.onrender.com`).

### 2. Android — App Links

На домене должен быть доступен файл:

**URL:** `https://workflow-back-zpk4.onrender.com/.well-known/assetlinks.json`  
(Content-Type: `application/json`)

В **kcell-service-front** файл создан:  
`public/.well-known/assetlinks.json`

**Важно:** замените `REPLACE_WITH_SHA256_FINGERPRINT` на SHA-256 отпечаток сертификата подписи приложения (EAS Build: `eas credentials -p android` → SHA256 Fingerprint; или Google Play Console → Release → Setup → App Signing).

Можно указать несколько отпечатков (релизный ключ, upload key, отладочный).

### 3. Деплой

Убедитесь, что при деплое сайта папка `public/.well-known/` отдаётся по путям:

- `/.well-known/apple-app-site-association`
- `/.well-known/assetlinks.json`

Проверка Android: https://developers.google.com/digital-asset-links/tools/generator или установка приложения и переход по ссылке (через 20+ секунд после установки верификация может обновиться).

## Приглашение в БЦ: `/i/<код>`

Ссылку или QR-код с адресом `https://app.tmk-workflow.kz/i/<код>` администрация БЦ даёт будущим клиентам. Экран — `app/i/[code].tsx`, то же открывает `workflowmobile://i/<код>`.

| Кто открыл | Что увидит |
| --- | --- |
| Не вошёл, приглашение действует | регистрация с уже выбранным БЦ |
| Не вошёл, БЦ узнать не удалось (нет сети) | обычная регистрация и «Вернуться к приглашению» |
| БЦ закрыт или организация заблокирована | «Регистрация по этому приглашению недоступна» |
| Запрос уже на проверке | статус запроса |
| Вошёл в аккаунт | «Вы уже вошли»: организация и права не меняются |

- **iOS**: `/i/*` уже есть в `apple-app-site-association`.
- **Android**: `/i/` добавлен в `intentFilters` в **app.json**. Это нативная настройка: ссылка откроет приложение только после новой сборки в магазине. Пока её нет или `assetlinks.json` не заполнен, откроется страница сайта: там можно зарегистрироваться или нажать «Открыть приложение».
- Если приложение не установлено, сайт показывает страницу приглашения (`kcell-service-front/app/i/[code]`): установить приложение или зарегистрироваться прямо на сайте, шаги те же. Магазин не передаёт код приложению: после установки ссылку открывают ещё раз.

## Итог

После настройки AASA и assetlinks на домене **app.tmk-workflow.kz** и пересборки мобильного приложения ссылки из «Поделиться в WhatsApp» будут открывать заявку в приложении, если оно установлено; иначе — на сайте в браузере.
