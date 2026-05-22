import { randomBytes } from "crypto";

const store = new Map<string, string>();

export function storeQuery(modelName: string): string {
  const key = randomBytes(4).toString("hex");
  store.set(key, modelName);
  return key;
}

export function getQuery(key: string): string | undefined {
  return store.get(key);
}
