import { randomBytes } from "node:crypto";
import { ed25519 } from "../../src/ssh-encryption/ed25519.ts";
import { rsa } from "../../src/ssh-encryption/rsa.ts";
import { parsePublicKeys, unlockPrivateKey } from "../../src/ssh-encryption/ssh-keys.ts";
import { fixture, neverAsk, privateKeyFile } from "../fixtures.ts";

describe.each([
  ["rsa", rsa],
  ["ed25519", ed25519],
])("%s", (name, wrapper) => {
  const fileKey = randomBytes(16);
  const [publicKey] = parsePublicKeys(fixture(`${name}.pub`));

  it("unwraps what it wrapped", async () => {
    const privateKey = await unlockPrivateKey(privateKeyFile(name), neverAsk);

    const wrapped = wrapper.wrap(fileKey, publicKey!);

    expect(Buffer.from(wrapper.unwrap(wrapped, privateKey))).toEqual(fileKey);
  });

  it("refuses a tampered file key", async () => {
    const privateKey = await unlockPrivateKey(privateKeyFile(name), neverAsk);
    const { args, body } = wrapper.wrap(fileKey, publicKey!);
    const tampered = Uint8Array.from(body);
    tampered[0]! ^= 1;

    expect(() => wrapper.unwrap({ args, body: tampered }, privateKey)).toThrow();
  });

  it("never wraps the same way twice", () => {
    const first = wrapper.wrap(fileKey, publicKey!);
    const second = wrapper.wrap(fileKey, publicKey!);

    expect(first.body).not.toEqual(second.body);
  });
});
