import { Bot } from "grammy";
import { config } from "./config/env";
import { connectDB, disconnectDB } from "./db/connect";
import { handleStart, handleHelp, handleRate, handleMediaRate, handleResults, handleResult } from "./handlers/commands";
import { handleCallbackQuery } from "./handlers/callbacks";

const bot = new Bot(config.botToken);

bot.command("start", handleStart);
bot.command("help", handleHelp);
bot.command("rate", handleRate);
bot.command("results", handleResults);
bot.command("result", handleResult);

bot.on("message:photo", handleMediaRate);
bot.on("message:video", handleMediaRate);
bot.on("callback_query:data", handleCallbackQuery);

bot.catch((err) => {
  console.error("Bot error:", err.error);
});

async function main(): Promise<void> {
  await connectDB();
  console.log("Bot starting...");
  await bot.start();
}

function shutdown(signal: string): void {
  console.log(`\n${signal} received. Shutting down...`);
  bot.stop();
  disconnectDB().finally(() => process.exit(0));
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
