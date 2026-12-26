import { UnsupportedKeyError, WrongPassphraseError } from "../../src/ssh-encryption/errors.ts";
import {
  parsePublicKeys,
  peekPublicKey,
  unlockPrivateKey,
} from "../../src/ssh-encryption/ssh-keys.ts";
import { fixture, neverAsk, PASSPHRASE, privateKeyFile } from "../fixtures.ts";

function encodedPublicKey(name: string) {
  return Buffer.from(fixture(`${name}.pub`).split(" ")[1]!, "base64");
}

describe("parsePublicKeys", () => {
  it("reads every key and skips comments and blank lines", () => {
    const text = `# someone\n${fixture("rsa.pub")}\n\n${fixture("ed25519.pub")}`;

    const keys = parsePublicKeys(text);

    expect(keys.map((key) => key.type)).toEqual(["ssh-rsa", "ssh-ed25519"]);
    expect(keys[0]!.encoded).toEqual(encodedPublicKey("rsa"));
  });

  it.each([
    ["an ECDSA key", fixture("ecdsa.pub")],
    ["a hardware key", "sk-ssh-ed25519@openssh.com AAAA"],
    ["something else", "hello"],
  ])("rejects %s", (_name, line) => {
    expect(() => parsePublicKeys(line)).toThrow(UnsupportedKeyError);
  });
});

describe("unlockPrivateKey", () => {
  it.each(["rsa", "ed25519"])("reads an unlocked %s key", async (name) => {
    const key = await unlockPrivateKey(privateKeyFile(name), neverAsk);

    expect(key.type).toBe(`ssh-${name}`);
    expect(key.encodedPublicKey).toEqual(encodedPublicKey(name));
  });

  it.each(["rsa-locked", "ed25519-locked", "rsa-locked-pem"])(
    "asks for the passphrase of %s",
    async (name) => {
      const askPassphrase = vi.fn().mockResolvedValue(PASSPHRASE);

      const key = await unlockPrivateKey(privateKeyFile(name), askPassphrase);

      expect(askPassphrase).toHaveBeenCalledExactlyOnceWith(name);
      expect(key.encodedPublicKey).toEqual(encodedPublicKey(name));
    },
  );

  it.each(["rsa-locked", "ed25519-locked", "rsa-locked-pem"])(
    "rejects a wrong passphrase for %s",
    async (name) => {
      const unlock = unlockPrivateKey(privateKeyFile(name), async () => "nope!");

      await expect(unlock).rejects.toThrow(WrongPassphraseError);
    },
  );

  it("rejects a file that is not a private key", async () => {
    const file = { name: "notes.txt", contents: "hello" };

    await expect(unlockPrivateKey(file, neverAsk)).rejects.toThrow(UnsupportedKeyError);
  });
});

describe("peekPublicKey", () => {
  it.each(["rsa", "ed25519", "rsa-locked", "ed25519-locked"])(
    "reads the public half of %s without unlocking it",
    (name) => {
      expect(peekPublicKey(privateKeyFile(name))).toEqual(encodedPublicKey(name));
    },
  );

  it("returns undefined for a PEM key", () => {
    expect(peekPublicKey(privateKeyFile("rsa-locked-pem"))).toBeUndefined();
  });
});
