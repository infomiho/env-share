import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { StaleFileError, sharedFile } from "./shared-file/index.ts";
import type { PrivateKeyFile } from "./ssh-encryption/index.ts";

const env = sharedFile({
  local: ".env",
  encrypted: "secrets/env.age",
  publicKeys: "secrets/recipients",
});

try {
  await run(process.argv[2]);
} catch (error) {
  console.error(explain(error));
  process.exitCode = 1;
}

async function run(command: string | undefined) {
  switch (command) {
    case "pull": {
      const { backup } = await env.pull(findPrivateKeys(), askPassphrase);
      if (backup) console.log(`Saved your previous .env as ${backup}`);
      console.log("Updated .env");
      break;
    }
    case "push":
      await env.push();
      console.log("Commit secrets/env.age to share the change");
      break;
    default:
      throw new Error("Usage: env-share <pull|push>");
  }
}

function findPrivateKeys(): PrivateKeyFile[] {
  const sshFolder = join(homedir(), ".ssh");
  const candidates = process.env.SSH_KEY
    ? [process.env.SSH_KEY]
    : [join(sshFolder, "id_ed25519"), join(sshFolder, "id_rsa")];

  const found = candidates.filter((path) => existsSync(path));
  if (found.length === 0) {
    throw new Error(
      `No private key at ${candidates.join(" or ")}. Set SSH_KEY to the path of yours.`,
    );
  }
  return found.map((path) => ({
    name: path,
    contents: readFileSync(path, "utf8"),
  }));
}

async function askPassphrase(keyName: string): Promise<string> {
  if (!process.stdin.isTTY) {
    throw new Error(`${keyName} needs a passphrase, run this in a terminal`);
  }
  const hidden = new Writable({ write: (_chunk, _encoding, done) => done() });
  const prompt = createInterface({
    input: process.stdin,
    output: hidden,
    terminal: true,
  });
  process.stderr.write(`Passphrase for ${keyName}: `);

  try {
    return await prompt.question("");
  } finally {
    prompt.close();
    process.stderr.write("\n");
  }
}

function explain(error: unknown): string {
  if (error instanceof StaleFileError) {
    return `${error.message}, run env-share pull first`;
  }
  return error instanceof Error ? error.message : String(error);
}
