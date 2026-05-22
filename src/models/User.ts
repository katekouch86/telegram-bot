import { Schema, model } from "mongoose";

export interface IUser {
  telegramId: string;
  username?: string;
  firstName?: string;
  lastName?: string;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    telegramId: { type: String, required: true, unique: true },
    username: { type: String },
    firstName: { type: String },
    lastName: { type: String },
  },
  { timestamps: true, collection: "voting_users" }
);

export const User = model<IUser>("User", userSchema);
