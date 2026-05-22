import { config } from "../config/env";

export function isAdmin(telegramId: number | string): boolean {
  return config.adminIds.includes(String(telegramId));
}
