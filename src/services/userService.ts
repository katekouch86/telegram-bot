import {User} from "../models/User";

interface UserData {
    telegramId: string;
    username?: string;
    firstName?: string;
    lastName?: string;
}

export async function upsertUser(data: UserData): Promise<void> {
    await User.findOneAndUpdate(
        {telegramId: data.telegramId},
        {
            $set: {
                username: data.username,
                firstName: data.firstName,
                lastName: data.lastName,
            },
            $setOnInsert: {telegramId: data.telegramId},
        },
        {upsert: true}
    );
}
