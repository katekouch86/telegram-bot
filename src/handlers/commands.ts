import {CommandContext, Context} from "grammy";
import {isAdmin} from "../utils/admin";
import {isGroupChat, safeDeleteCommand, replyOrPrivate} from "../utils/chat";
import {createPoll, setVotingMessageId} from "../services/pollService";
import {buildRatingKeyboard, buildRatingMessage, buildResultsMenuKeyboard} from "../utils/keyboards";
import {storeQuery} from "../utils/queryStore";

export async function handleStart(ctx: CommandContext<Context>): Promise<void> {
    if (isGroupChat(ctx)) {
        await safeDeleteCommand(ctx);
        return;
    }
    await ctx.reply("Il bot funziona! Usa /help per la lista dei comandi.");
}

export async function handleHelp(ctx: CommandContext<Context>): Promise<void> {
    const lines = [
        "<b>Comandi disponibili:</b>",
        "",
        "/start — verifica il funzionamento del bot",
        "/help — mostra la lista dei comandi",
        "/rate Nome Modella — crea un sondaggio di valutazione (solo admin, nei gruppi)",
        "/results — apre il menu dei risultati (solo admin, in chat privata)",
        "/result Nome Modella — risultati per una modella (solo admin, in chat privata)",
    ];

    await replyOrPrivate(ctx, lines.join("\n"));
}

export async function handleRate(ctx: CommandContext<Context>): Promise<void> {
    const userId = ctx.from?.id;

    if (!userId || !isAdmin(userId)) {
        await replyOrPrivate(ctx, "Non hai i permessi per usare questo comando.");
        return;
    }

    const chatType = ctx.chat?.type;
    if (chatType !== "group" && chatType !== "supergroup") {
        await ctx.reply("Questo comando funziona solo nei gruppi.");
        return;
    }

    const modelName = ctx.match?.toString().trim();
    if (!modelName) {
        await replyOrPrivate(ctx, "Specifica il nome della modella. Esempio: /rate Lady Adelina");
        return;
    }

    const chatId = String(ctx.chat.id);
    const replyToMessageId = ctx.message?.reply_to_message?.message_id;

    const poll = await createPoll({
        chatId,
        modelName,
        createdByTelegramId: String(userId),
        originalPostMessageId: replyToMessageId,
        mediaType: "text",
    });

    const pollIdStr = poll._id.toString();
    const messageText = buildRatingMessage(modelName, null);

    const sendOptions: Parameters<typeof ctx.reply>[1] = {
        parse_mode: "HTML",
        reply_markup: buildRatingKeyboard(pollIdStr),
    };

    if (replyToMessageId) {
        sendOptions.reply_parameters = {message_id: replyToMessageId};
    }

    const message = await ctx.reply(messageText, sendOptions);
    await setVotingMessageId(pollIdStr, message.message_id);

    await safeDeleteCommand(ctx);
}

export async function handleMediaRate(ctx: Context): Promise<void> {
    const caption = ctx.message?.caption;
    if (!caption) return;

    const match = caption.match(/^\/rate[@\w]*\s+(.*)/);
    if (!match) return;

    const userId = ctx.from?.id;
    if (!userId || !isAdmin(userId)) {
        await replyOrPrivate(ctx, "Non hai i permessi per usare questo comando.");
        return;
    }

    const chatType = ctx.chat?.type;
    if (chatType !== "group" && chatType !== "supergroup") {
        return;
    }

    const modelName = match[1].trim();
    if (!modelName) {
        await replyOrPrivate(ctx, "Specifica il nome della modella. Esempio: /rate Lady Adelina");
        return;
    }

    const photos = ctx.message!.photo;
    const video = ctx.message!.video;

    let mediaType: "photo" | "video";
    let fileId: string;

    if (photos && photos.length > 0) {
        mediaType = "photo";
        fileId = photos[photos.length - 1].file_id;
    } else if (video) {
        mediaType = "video";
        fileId = video.file_id;
    } else {
        return;
    }

    const chatId = String(ctx.chat!.id);

    const poll = await createPoll({
        chatId,
        modelName,
        createdByTelegramId: String(userId),
        mediaType,
        mediaFileId: fileId,
    });

    const pollIdStr = poll._id.toString();
    const captionText = buildRatingMessage(modelName, null);

    const sendMethod = mediaType === "photo"
        ? ctx.api.sendPhoto.bind(ctx.api)
        : ctx.api.sendVideo.bind(ctx.api);

    const botMessage = await sendMethod(ctx.chat!.id, fileId, {
        caption: captionText,
        parse_mode: "HTML",
        reply_markup: buildRatingKeyboard(pollIdStr),
    });

    await setVotingMessageId(pollIdStr, botMessage.message_id);

    await safeDeleteCommand(ctx);
}

export async function handleResults(ctx: CommandContext<Context>): Promise<void> {
    if (isGroupChat(ctx)) {
        await replyOrPrivate(ctx, "I risultati sono disponibili solo in chat privata con il bot.");
        return;
    }

    const userId = ctx.from?.id;
    if (!userId || !isAdmin(userId)) {
        await ctx.reply("Non hai i permessi per usare questo comando.");
        return;
    }

    const modelName = ctx.match?.toString().trim();

    if (modelName) {
        const queryKey = storeQuery(modelName);

        const text = [
            `📊 <b>Risultati per: ${modelName}</b>`,
            "",
            "Scegli quanti sondaggi vuoi vedere:",
        ].join("\n");

        await ctx.reply(text, {
            parse_mode: "HTML",
            reply_markup: buildResultsMenuKeyboard("model", queryKey),
        });
    } else {
        const text = [
            "📊 <b>Risultati</b>",
            "",
            "Scegli quanti sondaggi vuoi vedere:",
        ].join("\n");

        await ctx.reply(text, {
            parse_mode: "HTML",
            reply_markup: buildResultsMenuKeyboard("all"),
        });
    }
}

export async function handleResult(ctx: CommandContext<Context>): Promise<void> {
    if (isGroupChat(ctx)) {
        await replyOrPrivate(ctx, "I risultati sono disponibili solo in chat privata con il bot.");
        return;
    }

    const userId = ctx.from?.id;
    if (!userId || !isAdmin(userId)) {
        await ctx.reply("Non hai i permessi per usare questo comando.");
        return;
    }

    const modelName = ctx.match?.toString().trim();
    if (!modelName) {
        await ctx.reply("Specifica il nome della modella. Esempio: /result Lady Adelina");
        return;
    }

    const queryKey = storeQuery(modelName);

    const text = [
        `📊 <b>Risultati per: ${modelName}</b>`,
        "",
        "Scegli quanti sondaggi vuoi vedere:",
    ].join("\n");

    await ctx.reply(text, {
        parse_mode: "HTML",
        reply_markup: buildResultsMenuKeyboard("model", queryKey),
    });
}
