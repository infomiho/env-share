import { createHash } from "node:crypto";
import { armor, Decrypter, Encrypter, type Identity, type Recipient, Stanza } from "age-encryption";
import { encodeBase64 } from "./base64.ts";
import { ed25519 } from "./ed25519.ts";
import { NoMatchingKeyError, NoPublicKeysError } from "./errors.ts";
import type { FileKeyWrapper } from "./file-key.ts";
import { rsa } from "./rsa.ts";
import {
  type AskPassphrase,
  type PrivateKeyFile,
  parsePublicKeys,
  peekPublicKey,
  type SshKeyType,
  type SshPublicKey,
  unlockPrivateKey,
} from "./ssh-keys.ts";

export {
  NoMatchingKeyError,
  NoPublicKeysError,
  UnsupportedKeyError,
  WrongPassphraseError,
} from "./errors.ts";
export type { AskPassphrase, PrivateKeyFile } from "./ssh-keys.ts";

const wrappers: Record<SshKeyType, FileKeyWrapper> = {
  "ssh-rsa": rsa,
  "ssh-ed25519": ed25519,
};

/**
 * Encrypts to every key in `publicKeys`, which is text in the `authorized_keys`
 * format. The result is an armored age file that the `age` command can open.
 */
export async function encrypt(plaintext: Uint8Array, publicKeys: string): Promise<string> {
  const recipients = parsePublicKeys(publicKeys).map(recipientFor);
  if (recipients.length === 0) throw new NoPublicKeysError();

  const encrypter = new Encrypter();
  for (const recipient of recipients) encrypter.addRecipient(recipient);
  return armor.encode(await encrypter.encrypt(plaintext));
}

/** Asks for a passphrase only when a locked key is needed to open the file. */
export async function decrypt(
  ciphertext: string,
  privateKeys: PrivateKeyFile[],
  askPassphrase: AskPassphrase,
): Promise<Uint8Array> {
  const decrypter = new Decrypter();
  decrypter.addIdentity(identityFor(privateKeys, askPassphrase));
  return decrypter.decrypt(armor.decode(ciphertext));
}

function recipientFor(publicKey: SshPublicKey): Recipient {
  return {
    wrapFileKey(fileKey) {
      const { args, body } = wrappers[publicKey.type].wrap(fileKey, publicKey);
      const tag = keyTag(publicKey.encoded);
      return [new Stanza([publicKey.type, tag, ...args], body)];
    },
  };
}

function identityFor(privateKeys: PrivateKeyFile[], askPassphrase: AskPassphrase): Identity {
  return {
    async unwrapFileKey(stanzas) {
      for (const file of privateKeys) {
        const publicKey = peekPublicKey(file);
        if (publicKey && !findStanza(stanzas, publicKey)) continue;

        const privateKey = await unlockPrivateKey(file, askPassphrase);
        const stanza = findStanza(stanzas, privateKey.encodedPublicKey);
        if (!stanza) continue;

        const [, , ...args] = stanza.args;
        const wrapped = { args, body: stanza.body };
        return wrappers[privateKey.type].unwrap(wrapped, privateKey);
      }
      throw new NoMatchingKeyError();
    },
  };
}

function findStanza(stanzas: Stanza[], encodedPublicKey: Buffer) {
  const tag = keyTag(encodedPublicKey);
  return stanzas.find(({ args: [type = "", stanzaTag] }) => type in wrappers && stanzaTag === tag);
}

function keyTag(encodedPublicKey: Buffer): string {
  const hash = createHash("sha256").update(encodedPublicKey).digest();
  return encodeBase64(hash.subarray(0, 4));
}
