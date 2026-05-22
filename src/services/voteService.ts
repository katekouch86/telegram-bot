import { Vote, Criterion } from "../models/Vote";
import { Types } from "mongoose";

type VoteStatus = "saved" | "already_voted";

export async function saveVote(
  pollId: string,
  telegramId: string,
  criterion: Criterion,
  value: number
): Promise<VoteStatus> {
  const existing = await Vote.findOne({
    pollId: new Types.ObjectId(pollId),
    telegramId,
    criterion,
  });

  if (existing) {
    return "already_voted";
  }

  await Vote.create({
    pollId: new Types.ObjectId(pollId),
    telegramId,
    criterion,
    value,
  });

  return "saved";
}
