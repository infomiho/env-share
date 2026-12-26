import {
  decrypt,
  encrypt,
  NoMatchingKeyError,
  NoPublicKeysError,
  UnsupportedKeyError,
} from "../../src/ssh-encryption/index.ts";
import { fixture, neverAsk, PASSPHRASE, privateKeyFile } from "../fixtures.ts";

const text = (bytes: Uint8Array) => Buffer.from(bytes).toString();

describe("opening a file made by the age command", () => {
  const messageFromAge = fixture("message.age");

  it.each(["rsa", "ed25519"])("works with an %s key", async (name) => {
    const opened = await decrypt(messageFromAge, [privateKeyFile(name)], neverAsk);

    expect(text(opened)).toBe("hello from age\n");
  });

  it.each(["rsa-locked", "ed25519-locked", "rsa-locked-pem"])("works with %s", async (name) => {
    const opened = await decrypt(messageFromAge, [privateKeyFile(name)], async () => PASSPHRASE);

    expect(text(opened)).toBe("hello from age\n");
  });
});

describe("encrypt and decrypt", () => {
  const secret = Buffer.from("TOKEN=šećer\n");

  it("lets every recipient open the file", async () => {
    const publicKeys = fixture("rsa.pub") + fixture("ed25519.pub");

    const encrypted = await encrypt(secret, publicKeys);

    for (const name of ["rsa", "ed25519"]) {
      const opened = await decrypt(encrypted, [privateKeyFile(name)], neverAsk);
      expect(text(opened)).toBe(secret.toString());
    }
  });

  it("tries each private key", async () => {
    const encrypted = await encrypt(secret, fixture("rsa.pub"));
    const privateKeys = [privateKeyFile("outsider"), privateKeyFile("rsa")];

    const opened = await decrypt(encrypted, privateKeys, neverAsk);

    expect(text(opened)).toBe(secret.toString());
  });

  it("doesn't ask for the passphrase of a key that can't open the file", async () => {
    const encrypted = await encrypt(secret, fixture("rsa.pub"));
    const privateKeys = [privateKeyFile("ed25519-locked"), privateKeyFile("rsa")];

    const opened = await decrypt(encrypted, privateKeys, neverAsk);

    expect(text(opened)).toBe(secret.toString());
  });

  it("fails without a matching key", async () => {
    const encrypted = await encrypt(secret, fixture("rsa.pub"));

    await expect(decrypt(encrypted, [privateKeyFile("outsider")], neverAsk)).rejects.toThrow(
      NoMatchingKeyError,
    );
  });

  it("refuses to encrypt to nobody", async () => {
    await expect(encrypt(secret, "# nobody\n")).rejects.toThrow(NoPublicKeysError);
  });

  it("refuses to encrypt when a key is not supported", async () => {
    const publicKeys = fixture("rsa.pub") + fixture("ecdsa.pub");

    await expect(encrypt(secret, publicKeys)).rejects.toThrow(UnsupportedKeyError);
  });
});
