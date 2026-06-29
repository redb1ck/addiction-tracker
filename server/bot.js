const TelegramBot =
require("node-telegram-bot-api");

const TOKEN = process.env.BOT_TOKEN;

if (!TOKEN) {
  throw new Error("BOT_TOKEN must be set in server/.env");
}

const bot =
new TelegramBot(
  TOKEN,
  {
    polling: true,
  }
);

async function getTelegramPhotoUrl(userId) {
  try {
    const photos = await bot.getUserProfilePhotos(userId, { limit: 1 });
    const sizes = photos.photos?.[0] || [];
    const photo = sizes[sizes.length - 1];

    if (!photo?.file_id) {
      return "";
    }

    return await bot.getFileLink(photo.file_id);
  } catch (error) {
    console.log("Telegram photo error:", error.message);
    return "";
  }
}

bot.on(
  "message",
  async (msg) => {

    console.log(
      "CHAT ID:",
      msg.chat.id
    );

    const code =
      String(
        msg.text || ""
      ).trim();

    console.log(
      "Код от пользователя:",
      code
    );

    if (
      global.telegramAuthCodes &&
      global.telegramAuthCodes[code]
    ) {

      console.log(
        "КОД НАЙДЕН"
      );

      global.telegramAuthCodes[
        code
      ].verified = true;
      const telegramId = msg.from?.id || msg.chat.id;
      const photoUrl = await getTelegramPhotoUrl(telegramId);

      global.telegramAuthCodes[
        code
      ].telegramUser = {
        id: telegramId,
        username: msg.from?.username || "",
        firstName: msg.from?.first_name || "",
        lastName: msg.from?.last_name || "",
        photoUrl,
      };

      bot.sendMessage(
        msg.chat.id,
        "✅ Авторизация подтверждена"
      );

      return;
    }

    if (code === "/start") {

      bot.sendMessage(
        msg.chat.id,
        `Ваш Chat ID:\n${msg.chat.id}`
      );

      return;
    }

    bot.sendMessage(
      msg.chat.id,
      "❌ Код не найден"
    );

  }
);

global.telegramBot = bot;

console.log(
  "Telegram Bot started"
);
