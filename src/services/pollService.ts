import { Poll, IPoll } from "../models/Poll";
import { HydratedDocument } from "mongoose";

interface CreatePollParams {
  chatId: string;
  modelName: string;
  createdByTelegramId: string;
  originalPostMessageId?: number;
  mediaType?: "text" | "photo" | "video";
  mediaFileId?: string;
}

export async function createPoll(
  params: CreatePollParams
): Promise<HydratedDocument<IPoll>> {
  const poll = new Poll({
    chatId: params.chatId,
    modelName: params.modelName,
    createdByTelegramId: params.createdByTelegramId,
    originalPostMessageId: params.originalPostMessageId,
    mediaType: params.mediaType,
    mediaFileId: params.mediaFileId,
    status: "active",
  });
  await poll.save();
  return poll;
}

export async function setVotingMessageId(
  pollId: string,
  votingMessageId: number
): Promise<void> {
  await Poll.findByIdAndUpdate(pollId, { votingMessageId });
}

export async function getActivePoll(
  chatId: string
): Promise<HydratedDocument<IPoll> | null> {
  return Poll.findOne({ chatId, status: "active" }).sort({ createdAt: -1 });
}

export async function getLatestPolls(
  limit?: number
): Promise<HydratedDocument<IPoll>[]> {
  const query = Poll.find().sort({ createdAt: -1 });
  if (limit) query.limit(limit);
  return query;
}

export async function getPollsByModelName(
  modelName: string,
  limit?: number
): Promise<HydratedDocument<IPoll>[]> {
  const escaped = modelName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const query = Poll.find({
    modelName: { $regex: escaped, $options: "i" },
  }).sort({ createdAt: -1 });
  if (limit) query.limit(limit);
  return query;
}

export async function getPollById(
  pollId: string
): Promise<HydratedDocument<IPoll> | null> {
  return Poll.findById(pollId);
}
