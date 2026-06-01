import dotenv from "dotenv";

dotenv.config();

export const config = {
    botToken: process.env.BOT_TOKEN!,
    mongodbUri: process.env.MONGODB_URI!,
    adminIds: (process.env.ADMIN_IDS || "").split(",").map((id) => id.trim()).filter(Boolean),
    nodeEnv: process.env.NODE_ENV || "development",
};

const required = ["BOT_TOKEN", "MONGODB_URI", "ADMIN_IDS"] as const;

for (const key of required) {
    if (!process.env[key]) {
        console.error(`Missing required environment variable: ${key}`);
        process.exit(1);
    }
}
