import {Context} from "grammy";
import {Criterion} from "../models/Vote";
import {saveVote} from "../services/voteService";
import {upsertUser} from "../services/userService";
import {getPollResults} from "../services/resultService";
import {getLatestPolls, getPollsByModelName, getPollById} from "../services/pollService";
import {isAdmin} from "../utils/admin";
import {getQuery} from "../utils/queryStore";
import {
    buildRatingKeyboard,
    buildRatingMessage,
    buildResultsChunk,
    PollResultEntry,
} from "../utils/keyboards";
import {IPoll} from "../models/Poll";
import {HydratedDocument} from "mongoose";

const CHUNK_SIZE = 10;

const validCriteria: Criterion[] = ["cleanliness", "service", "photo_match"];

export async function handleCallbackQuery(ctx: Context): Promise<void> {
    const data = ctx.callbackQuery?.data;
    if (!data) return;

    if (data.startsWith("label:")) {
        await ctx.answerCallbackQuery({text: "Scegli un voto da 1⭐ a 5⭐"});
        return;
    }

    if (data.startsWith("vote:")) {
        await handleVote(ctx, data);
        return;
    }

    if (data.startsWith("results:")) {
        await handleResultsCallback(ctx, data);
        return;
    }
}

async function handleVote(ctx: Context, data: string): Promise<void> {
    const parts = data.split(":");
    if (parts.length !== 4) {
        await ctx.answerCallbackQuery({text: "Errore nei dati."});
        return;
    }

    const [, pollId, criterion, valueStr] = parts;
    const value = parseInt(valueStr, 10);

    if (!validCriteria.includes(criterion as Criterion)) {
        await ctx.answerCallbackQuery({text: "Criterio sconosciuto."});
        return;
    }

    if (isNaN(value) || value < 1 || value > 5) {
        await ctx.answerCallbackQuery({text: "Voto non valido."});
        return;
    }

    const from = ctx.callbackQuery!.from;
    const telegramId = String(from.id);

    await upsertUser({
        telegramId,
        username: from.username,
        firstName: from.first_name,
        lastName: from.last_name,
    });

    const status = await saveVote(pollId, telegramId, criterion as Criterion, value);

    if (status === "already_voted") {
        await ctx.answerCallbackQuery({
            text: "Hai già valutato questo criterio.",
        });
        return;
    }

    await ctx.answerCallbackQuery({text: "Valutazione salvata"});

    const poll = await getPollById(pollId);
    if (!poll || !poll.votingMessageId) return;

    const results = await getPollResults(pollId);
    const updatedText = buildRatingMessage(poll.modelName, results);

    try {
        const chatIdNum = Number(poll.chatId);
        const keyboard = buildRatingKeyboard(pollId);

        if (poll.mediaType === "photo" || poll.mediaType === "video") {
            await ctx.api.editMessageCaption(chatIdNum, poll.votingMessageId, {
                caption: updatedText,
                parse_mode: "HTML",
                reply_markup: keyboard,
            });
        } else {
            await ctx.api.editMessageText(
                chatIdNum,
                poll.votingMessageId,
                updatedText,
                {
                    parse_mode: "HTML",
                    reply_markup: keyboard,
                }
            );
        }
    } catch {
        // Message may not have changed visually — ignore edit errors
    }
}

async function handleResultsCallback(ctx: Context, data: string): Promise<void> {
    const userId = ctx.callbackQuery!.from.id;

    if (!isAdmin(userId)) {
        await ctx.answerCallbackQuery({text: "Non hai i permessi."});
        return;
    }

    // results:all:5  OR  results:model:5:queryKey
    const parts = data.split(":");
    const mode = parts[1]; // "all" | "model"
    const limitStr = parts[2]; // "5" | "10" | "20" | "50" | "all"
    const limit = limitStr === "all" ? undefined : parseInt(limitStr, 10);

    let polls: HydratedDocument<IPoll>[];
    let header: string;

    if (mode === "model") {
        const queryKey = parts[3];
        const modelName = getQuery(queryKey);
        if (!modelName) {
            await ctx.answerCallbackQuery({text: "Sessione scaduta. Riprova /result"});
            return;
        }
        polls = await getPollsByModelName(modelName, limit);
        header = `📊 <b>Risultati per: ${modelName}</b>`;
        if (polls.length === 0) {
            await ctx.answerCallbackQuery();
            await ctx.reply("Nessun sondaggio trovato per questa modella.", {
                parse_mode: "HTML",
            });
            return;
        }
    } else {
        polls = await getLatestPolls(limit);
        header = "📊 <b>Tutti i sondaggi</b>";
        if (polls.length === 0) {
            await ctx.answerCallbackQuery();
            await ctx.reply("Nessun sondaggio trovato.", {parse_mode: "HTML"});
            return;
        }
    }

    await ctx.answerCallbackQuery();

    const entries: PollResultEntry[] = await Promise.all(
        polls.map(async (poll) => ({
            modelName: poll.modelName,
            mediaType: poll.mediaType,
            results: await getPollResults(poll._id.toString()),
        }))
    );

    for (let i = 0; i < entries.length; i += CHUNK_SIZE) {
        const chunk = entries.slice(i, i + CHUNK_SIZE);
        const isFirst = i === 0;
        const text = buildResultsChunk(chunk, i, isFirst ? header : undefined);
        await ctx.reply(text, {parse_mode: "HTML"});
    }
}
