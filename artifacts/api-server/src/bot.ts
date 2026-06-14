import TelegramBot from "node-telegram-bot-api";
import { logger } from "./lib/logger";

const token = process.env["TELEGRAM_BOT_TOKEN"];
const groupId = process.env["TELEGRAM_GROUP_ID"];

if (!token) {
  throw new Error("TELEGRAM_BOT_TOKEN is required");
}

if (!groupId) {
  throw new Error("TELEGRAM_GROUP_ID is required");
}

const bot = new TelegramBot(token, {
  polling: {
    interval: 1000,
    params: {
      timeout: 10,
      allowed_updates: ["chat_member", "my_chat_member"],
    },
  },
});

function formatUser(member: TelegramBot.ChatMember): string {
  const user = member.user;
  if (user.username) {
    return `@${user.username}`;
  }
  const name = [user.first_name, user.last_name].filter(Boolean).join(" ");
  return name || `id:${user.id}`;
}

bot.on("chat_member", (update) => {
  const { old_chat_member, new_chat_member, chat } = update;

  const wasIn = ["member", "administrator", "creator"].includes(
    old_chat_member.status,
  );
  const isIn = ["member", "administrator", "creator"].includes(
    new_chat_member.status,
  );

  const userStr = formatUser(new_chat_member);
  const channelTitle = chat.title || chat.username || String(chat.id);

  if (!wasIn && isIn) {
    const text = `✅ Новий підписник у каналі "${channelTitle}"\nКористувач: ${userStr}`;
    bot.sendMessage(groupId!, text).catch((err) => {
      logger.error({ err }, "Failed to send join notification");
    });
    logger.info({ user: userStr, channel: channelTitle }, "New subscriber");
  } else if (wasIn && !isIn) {
    const text = `❌ Відписався від каналу "${channelTitle}"\nКористувач: ${userStr}`;
    bot.sendMessage(groupId!, text).catch((err) => {
      logger.error({ err }, "Failed to send leave notification");
    });
    logger.info({ user: userStr, channel: channelTitle }, "Unsubscribed");
  }
});

bot.on("polling_error", (err) => {
  logger.error({ err: err.message }, "Telegram polling error");
});

bot.on("error", (err) => {
  logger.error({ err: err.message }, "Telegram bot error");
});

export function startBot() {
  logger.info("Telegram bot started (polling)");
  return bot;
}

export default bot;
