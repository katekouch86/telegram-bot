import { Schema, model } from "mongoose";

export interface IPoll {
  chatId: string;
  modelName: string;
  votingMessageId?: number;
  originalPostMessageId?: number;
  mediaType?: "text" | "photo" | "video";
  mediaFileId?: string;
  createdByTelegramId: string;
  status: "active" | "closed";
  createdAt: Date;
  updatedAt: Date;
}

const pollSchema = new Schema<IPoll>(
  {
    chatId: { type: String, required: true },
    modelName: { type: String, required: true },
    votingMessageId: { type: Number },
    originalPostMessageId: { type: Number },
    mediaType: { type: String, enum: ["text", "photo", "video"] },
    mediaFileId: { type: String },
    createdByTelegramId: { type: String, required: true },
    status: { type: String, enum: ["active", "closed"], default: "active" },
  },
  { timestamps: true, collection: "voting_polls" }
);

export const Poll = model<IPoll>("Poll", pollSchema);
