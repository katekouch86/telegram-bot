import { Schema, model, Types } from "mongoose";

export type Criterion = "cleanliness" | "service" | "photo_match";

export interface IVote {
  pollId: Types.ObjectId;
  telegramId: string;
  criterion: Criterion;
  value: number;
  createdAt: Date;
  updatedAt: Date;
}

const voteSchema = new Schema<IVote>(
  {
    pollId: { type: Schema.Types.ObjectId, required: true, ref: "Poll" },
    telegramId: { type: String, required: true },
    criterion: {
      type: String,
      enum: ["cleanliness", "service", "photo_match"],
      required: true,
    },
    value: { type: Number, required: true, min: 1, max: 5 },
  },
  { timestamps: true, collection: "voting_votes" }
);

voteSchema.index({ pollId: 1, telegramId: 1, criterion: 1 }, { unique: true });

export const Vote = model<IVote>("Vote", voteSchema);
