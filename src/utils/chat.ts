import { Context } from "grammy";

export function isGroupChat(ctx: Context): boolean {
  const type = ctx.chat?.type;
  return type === "group" || type === "supergroup";
}

export async function safeDeleteCommand(ctx: Context): Promise<void> {
  if (!isGroupChat(ctx)) return;
  try {
    await ctx.api.deleteMessage(ctx.chat!.id, ctx.message!.message_id);
  } catch {
    // Best-effort — bot may lack delete permission
  }
}

export async function safeSendPrivate(
  ctx: Context,
  userId: number,
  text: string
): Promise<void> {
  try {
    await ctx.api.sendMessage(userId, text, { parse_mode: "HTML" });
  } catch {
    // User hasn't started the bot — silently ignore
  }
}

export async function replyOrPrivate(
  ctx: Context,
  text: string
): Promise<void> {
  if (isGroupChat(ctx)) {
    await safeDeleteCommand(ctx);
    if (ctx.from?.id) {
      await safeSendPrivate(ctx, ctx.from.id, text);
    }
  } else {
    await ctx.reply(text, { parse_mode: "HTML" });
  }
}
