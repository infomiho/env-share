import { mkdtemp, readdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { StaleFileError, sharedFile } from "../../src/shared-file/index.ts";
import { encrypt, NoMatchingKeyError } from "../../src/ssh-encryption/index.ts";
import { fixture, neverAsk, privateKeyFile } from "../fixtures.ts";

const myKeys = [privateKeyFile("ed25519")];

let folder: string;
let paths: { local: string; encrypted: string; publicKeys: string };

beforeEach(async () => {
  folder = await mkdtemp(join(tmpdir(), "shared-file-"));
  paths = {
    local: join(folder, ".env"),
    encrypted: join(folder, "env.age"),
    publicKeys: join(folder, "recipients"),
  };
  await writeFile(paths.publicKeys, fixture("ed25519.pub"));
});

afterEach(() => rm(folder, { recursive: true }));

async function teammatePushes(contents: string) {
  const encrypted = await encrypt(Buffer.from(contents), fixture("ed25519.pub"));
  await writeFile(paths.encrypted, encrypted);
}

const localContents = () => readFile(paths.local, "utf8");

describe("pull", () => {
  it("creates a local file only you can read", async () => {
    await teammatePushes("A=1");

    const { backup } = await sharedFile(paths).pull(myKeys, neverAsk);

    expect(await localContents()).toBe("A=1");
    expect((await stat(paths.local)).mode & 0o777).toBe(0o600);
    expect(backup).toBeUndefined();
  });

  it("backs up a local file that differs", async () => {
    await teammatePushes("A=1");
    await writeFile(paths.local, "A=mine");

    const { backup } = await sharedFile(paths).pull(myKeys, neverAsk);

    expect(await localContents()).toBe("A=1");
    expect(await readFile(backup!, "utf8")).toBe("A=mine");
  });

  it("doesn't back up a local file that is the same", async () => {
    await teammatePushes("A=1");
    await sharedFile(paths).pull(myKeys, neverAsk);

    const { backup } = await sharedFile(paths).pull(myKeys, neverAsk);

    expect(backup).toBeUndefined();
  });

  it("leaves everything alone when it fails to decrypt", async () => {
    await teammatePushes("A=1");
    await writeFile(paths.local, "A=mine");
    const filesBefore = await readdir(folder);

    const pull = sharedFile(paths).pull([privateKeyFile("outsider")], neverAsk);

    await expect(pull).rejects.toThrow(NoMatchingKeyError);
    expect(await localContents()).toBe("A=mine");
    expect(await readdir(folder)).toEqual(filesBefore);
  });
});

describe("push", () => {
  it("shares the first version", async () => {
    await writeFile(paths.local, "A=1");

    await sharedFile(paths).push();

    await rm(paths.local);
    await sharedFile(paths).pull(myKeys, neverAsk);
    expect(await localContents()).toBe("A=1");
  });

  it("works again after a pull and after another push", async () => {
    await teammatePushes("A=1");
    await sharedFile(paths).pull(myKeys, neverAsk);

    await writeFile(paths.local, "A=2");
    await sharedFile(paths).push();
    await writeFile(paths.local, "A=3");

    await expect(sharedFile(paths).push()).resolves.toBeUndefined();
  });

  it.each([
    ["never pulled", async () => {}],
    [
      "a teammate pushed after the last pull",
      async () => {
        await sharedFile(paths).pull(myKeys, neverAsk);
        await teammatePushes("A=newer");
      },
    ],
  ])("refuses when %s", async (_name, arrange) => {
    await teammatePushes("A=1");
    await arrange();
    await writeFile(paths.local, "A=old");
    const encryptedBefore = await readFile(paths.encrypted, "utf8");

    await expect(sharedFile(paths).push()).rejects.toThrow(StaleFileError);
    expect(await readFile(paths.encrypted, "utf8")).toBe(encryptedBefore);
  });

  it("keeps the encrypted file when there are no keys to encrypt to", async () => {
    await writeFile(paths.local, "A=1");
    await sharedFile(paths).push();
    const encryptedBefore = await readFile(paths.encrypted, "utf8");
    await writeFile(paths.publicKeys, "# nobody\n");

    await expect(sharedFile(paths).push()).rejects.toThrow();
    expect(await readFile(paths.encrypted, "utf8")).toBe(encryptedBefore);
  });
});
