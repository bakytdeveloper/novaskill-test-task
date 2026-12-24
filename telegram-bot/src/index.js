const path = require('node:path');
const fs = require('node:fs');
const dotenv = require('dotenv');
const { Telegraf } = require('telegraf');
const { google } = require('googleapis');

// The .env file is kept in the repository root so all project settings are in one place.
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const required = ['BOT_TOKEN', 'GOOGLE_SHEET_ID'];
const missing = required.filter((key) => !process.env[key]);
if (missing.length) {
  console.error(`Missing environment variables: ${missing.join(', ')}`);
  process.exit(1);
}

const projectRoot = path.resolve(__dirname, '../..');
const credentialsPath = process.env.GOOGLE_APPLICATION_CREDENTIALS
  ? path.isAbsolute(process.env.GOOGLE_APPLICATION_CREDENTIALS)
    ? process.env.GOOGLE_APPLICATION_CREDENTIALS
    : path.resolve(projectRoot, process.env.GOOGLE_APPLICATION_CREDENTIALS)
  : path.resolve(projectRoot, 'telegram-bot/credentials/service-account.json');

if (!fs.existsSync(credentialsPath)) {
  console.error(`Google service-account key not found: ${credentialsPath}`);
  console.error('See README.md: create a service account and place its JSON key in telegram-bot/credentials/.');
  process.exit(1);
}

const bot = new Telegraf(process.env.BOT_TOKEN);
const auth = new google.auth.GoogleAuth({
  keyFile: credentialsPath,
  scopes: ['https://www.googleapis.com/auth/spreadsheets'],
});
const sheets = google.sheets({ version: 'v4', auth });
const spreadsheetId = process.env.GOOGLE_SHEET_ID;
const tab = process.env.GOOGLE_SHEET_TAB || 'Задача 2';

function describeMessage(message) {
  if (message.text) return message.text;
  if (message.caption) return message.caption;
  if (message.photo) return '[Фото]';
  if (message.video) return '[Видео]';
  if (message.voice) return '[Голосовое сообщение]';
  if (message.audio) return '[Аудио]';
  if (message.document) return `[Документ: ${message.document.file_name || 'без названия'}]`;
  if (message.sticker) return '[Стикер]';
  if (message.location) return `[Геолокация: ${message.location.latitude}, ${message.location.longitude}]`;
  if (message.contact) return `[Контакт: ${message.contact.first_name || ''}]`;
  return '[Сообщение без текстового содержимого]';
}

async function appendMessage(ctx) {
  const message = ctx.message;
  const from = message.from || {};
  const username = from.username ? `@${from.username}` : '';
  const fullName = [from.first_name, from.last_name].filter(Boolean).join(' ');
  const date = new Date(message.date * 1000).toISOString();
  const content = describeMessage(message);

  await sheets.spreadsheets.values.append({
    spreadsheetId,
    range: `'${tab.replace(/'/g, "''")}'!A:F`,
    // RAW prevents user-provided text beginning with '=' from being interpreted as a formula.
    valueInputOption: 'RAW',
    insertDataOption: 'INSERT_ROWS',
    requestBody: {
      values: [[date, String(from.id || ''), username, fullName, String(message.chat?.id || ''), content]],
    },
  });
  return { content };
}

bot.start(async (ctx) => {
  try {
    // /start is also an incoming user message, so keep it in the log.
    await appendMessage(ctx);
    await ctx.reply('Здравствуйте! Отправьте сообщение — я сохраню его в Google Таблицу. Каждое новое сообщение записывается отдельной строкой.');
  } catch (error) {
    console.error('Failed to process /start:', error);
    await ctx.reply('Бот запущен, но не удалось записать сообщение в таблицу. Проверьте настройки Google Sheets.');
  }
});

bot.on('message', async (ctx) => {
  try {
    await appendMessage(ctx);
    await ctx.reply('Спасибо! Сообщение сохранено в таблице.');
  } catch (error) {
    console.error('Failed to append Telegram message to Google Sheets:', error);
    await ctx.reply('Не удалось сохранить сообщение. Проверьте подключение и попробуйте немного позже.');
  }
});

bot.catch((error) => console.error('Telegram bot error:', error));

async function start() {
  const me = await bot.telegram.getMe();
  console.log(`Connecting bot @${me.username}`);

  if (process.env.WEBHOOK_DOMAIN) {
    if (!process.env.WEBHOOK_SECRET) {
      throw new Error('WEBHOOK_SECRET must be set when WEBHOOK_DOMAIN is enabled.');
    }
    const express = require('express');
    const port = Number(process.env.PORT || 3000);
    const secret = process.env.WEBHOOK_SECRET;
    const route = `/telegram/${secret}`;
    const app = express();
    app.use(bot.webhookCallback(route));
    app.get('/health', (_req, res) => res.json({ status: 'ok', bot: me.username }));
    await bot.telegram.setWebhook(`${process.env.WEBHOOK_DOMAIN.replace(/\/$/, '')}${route}`);
    app.listen(port, () => console.log(`Webhook server listening on port ${port}`));
  } else {
    await bot.launch();
    console.log('Bot started with long polling. Press Ctrl+C to stop.');
  }
}

start().catch((error) => {
  console.error('Could not start the Telegram bot:', error);
  process.exit(1);
});

process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));
