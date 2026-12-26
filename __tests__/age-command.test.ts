import { execFileSync } from "node:child_process";
import { copyFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { encrypt } from "../src/ssh-encryption/index.ts";
import { fixture, fixturePath } from "./fixtures.ts";

describe("the age command", () => {
  let folder: string;

  beforeEach(() => {
    folder = mkdtempSync(join(tmpdir(), "age-command-"));
  });

  afterEach(() => rmSync(folder, { recursive: true }));

  it.each(["rsa", "ed25519"])("opens what we encrypt to an %s key", async (name) => {
    const encrypted = await encrypt(Buffer.from("A=1"), fixture(`${name}.pub`));
    const privateKey = join(folder, name);
    copyFileSync(fixturePath(name), privateKey);

    const opened = execFileSync("age", ["--decrypt", "--identity", privateKey], {
      input: encrypted,
      encoding: "utf8",
    });

    expect(opened).toBe("A=1");
  });
});
