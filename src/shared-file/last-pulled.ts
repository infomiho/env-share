import { writeFile } from "node:fs/promises";
import { readIfExists } from "./read-if-exists.ts";

/** Remembers which encrypted version the local file came from. */
export function lastPulled(localPath: string) {
  const path = `${localPath}.last-pulled`;

  return {
    remember: (encrypted: string) => writeFile(path, encrypted),
    async matches(encrypted: string): Promise<boolean> {
      return (await readIfExists(path))?.toString() === encrypted;
    },
  };
}
