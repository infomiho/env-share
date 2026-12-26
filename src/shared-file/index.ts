import { readFile, rename, writeFile } from "node:fs/promises";
import {
  type AskPassphrase,
  decrypt,
  encrypt,
  type PrivateKeyFile,
} from "../ssh-encryption/index.ts";
import { lastPulled } from "./last-pulled.ts";
import { readIfExists } from "./read-if-exists.ts";

export interface SharedFilePaths {
  /** The plaintext file. Keep it, `.backup` and `.last-pulled` out of git. */
  local: string;
  encrypted: string;
  /** The SSH keys that can decrypt, in the `authorized_keys` format. */
  publicKeys: string;
}

export class StaleFileError extends Error {
  constructor(path: string) {
    super(`${path} changed since your last pull`);
  }
}

/** Keeps a local file and its encrypted copy in git in sync. */
export function sharedFile(paths: SharedFilePaths) {
  const pulled = lastPulled(paths.local);

  return {
    /** Replaces the local file. A version that differs is kept as a backup. */
    async pull(
      privateKeys: PrivateKeyFile[],
      askPassphrase: AskPassphrase,
    ): Promise<{ backup?: string }> {
      const encrypted = await readFile(paths.encrypted, "utf8");
      const contents = await decrypt(encrypted, privateKeys, askPassphrase);

      const backup = await backUpIfDifferent(paths.local, contents);
      await writeFile(paths.local, contents, { mode: 0o600 });
      await pulled.remember(encrypted);
      return { backup };
    },

    /** Throws StaleFileError if someone else pushed since the last pull. */
    async push(): Promise<void> {
      const current = await readIfExists(paths.encrypted);
      if (current && !(await pulled.matches(current.toString()))) {
        throw new StaleFileError(paths.encrypted);
      }

      const contents = await readFile(paths.local);
      const publicKeys = await readFile(paths.publicKeys, "utf8");
      const encrypted = await encrypt(contents, publicKeys);

      await writeFile(paths.encrypted, encrypted);
      await pulled.remember(encrypted);
    },
  };
}

async function backUpIfDifferent(path: string, contents: Uint8Array) {
  const existing = await readIfExists(path);
  if (!existing || existing.equals(contents)) return undefined;

  const backup = `${path}.backup`;
  await rename(path, backup);
  return backup;
}
