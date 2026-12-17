# Заявки з сайту в Telegram

Сайт статичний, тому токен бота не можна тримати в `js/main.js`: його побачить будь-хто.
Форма надсилає заявку на невеликий серверний посередник, а він уже пише в Telegram.
Тут лежить готовий посередник для Cloudflare Workers (безкоштовного тарифу вистачає).

## 1. Бот і чат

1. Створіть бота в [@BotFather](https://t.me/BotFather) командою `/newbot` і збережіть токен.
2. Додайте бота в групу адміністраторів школи (або напишіть йому особисто `/start`).
3. Дізнайтеся `chat_id`: відкрийте `https://api.telegram.org/bot<ТОКЕН>/getUpdates`
   після будь-якого повідомлення в чаті. У групи id від’ємний, на кшталт `-1001234567890`.

## 2. Worker

1. Cloudflare → Workers & Pages → Create → Worker, вставте код з `telegram-worker.js`, Deploy.
2. Settings → Variables and Secrets:
   - `BOT_TOKEN` — тип Secret;
   - `CHAT_ID`;
   - `ALLOWED_ORIGIN` — адреса сайту, наприклад `https://guitarrista.com.ua`.
3. Скопіюйте адресу воркера (`https://….workers.dev`).

## 3. Сайт

У `js/main.js` впишіть адресу воркера:

```js
const FORM_ENDPOINT = 'https://guitarrista-form.<акаунт>.workers.dev';
```

Поки `FORM_ENDPOINT` порожній, форма показує помилку з посиланням на Instagram,
щоб заявки не губилися непомітно.
