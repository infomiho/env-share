import { readFileSync } from "node:fs";
import { join } from "node:path";

export const PASSPHRASE = "correct horse";

export function fixturePath(name: string): string {
  return join(import.meta.dirname, "../__fixtures__", name);
}

export function fixture(name: string): string {
  return readFileSync(fixturePath(name), "utf8");
}

export function privateKeyFile(name: string) {
  return { name, contents: fixture(name) };
}

export async function neverAsk(keyName: string): Promise<string> {
  throw new Error(`Asked for the passphrase of ${keyName}`);
}
