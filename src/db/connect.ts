import mongoose from "mongoose";
import {config} from "../config/env";

export async function connectDB(): Promise<void> {
    await mongoose.connect(config.mongodbUri);
    console.log("Connected to MongoDB");
}

export async function disconnectDB(): Promise<void> {
    await mongoose.disconnect();
    console.log("Disconnected from MongoDB");
}
