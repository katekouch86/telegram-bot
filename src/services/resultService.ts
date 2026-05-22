import { Vote } from "../models/Vote";
import { Types } from "mongoose";

export interface PollResults {
  cleanliness: { avg: number; count: number };
  service: { avg: number; count: number };
  photoMatch: { avg: number; count: number };
  overall: number;
  uniqueVoters: number;
  totalVotes: number;
}

export async function getPollResults(
  pollId: string
): Promise<PollResults | null> {
  const objectId = new Types.ObjectId(pollId);

  const [aggregation, uniqueVoters, totalVotes] = await Promise.all([
    Vote.aggregate([
      { $match: { pollId: objectId } },
      {
        $group: {
          _id: "$criterion",
          avg: { $avg: "$value" },
          count: { $sum: 1 },
        },
      },
    ]),
    Vote.distinct("telegramId", { pollId: objectId }),
    Vote.countDocuments({ pollId: objectId }),
  ]);

  if (totalVotes === 0) return null;

  const stats: Record<string, { avg: number; count: number }> = {};
  for (const item of aggregation) {
    stats[item._id] = { avg: item.avg, count: item.count };
  }

  const cleanliness = stats["cleanliness"] || { avg: 0, count: 0 };
  const service = stats["service"] || { avg: 0, count: 0 };
  const photoMatch = stats["photo_match"] || { avg: 0, count: 0 };

  const filledAvgs = [cleanliness.avg, service.avg, photoMatch.avg].filter(
    (v) => v > 0
  );
  const overall =
    filledAvgs.length > 0
      ? filledAvgs.reduce((a, b) => a + b, 0) / filledAvgs.length
      : 0;

  return {
    cleanliness,
    service,
    photoMatch,
    overall,
    uniqueVoters: uniqueVoters.length,
    totalVotes,
  };
}
