import { createPrivateKey, createPublicKey, type KeyObject } from "node:crypto";
import sshpk from "sshpk";
import { UnsupportedKeyError, WrongPassphraseError } from "./errors.ts";

export type SshKeyType = "ssh-rsa" | "ssh-ed25519";

export interface SshPublicKey {
  type: SshKeyType;
  /** The key as SSH encodes it, which is the base64 part of a `.pub` line. */
  encoded: Buffer;
  key: KeyObject;
}

export interface SshPrivateKey {
  type: SshKeyType;
  encodedPublicKey: Buffer;
  key: KeyObject;
}

export interface PrivateKeyFile {
  name: string;
  contents: string;
}

export type AskPassphrase = (keyName: string) => Promise<string>;

/** Reads the `authorized_keys` format, which is also what github.com/<user>.keys serves. */
export function parsePublicKeys(text: string): SshPublicKey[] {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line !== "" && !line.startsWith("#"))
    .map(parsePublicKey);
}

function parsePublicKey(line: string): SshPublicKey {
  const [type = "", encoded = ""] = line.split(/\s+/);
  if (!isSupportedType(type)) throw new UnsupportedKeyError(line);

  return {
    type,
    encoded: Buffer.from(encoded, "base64"),
    key: createPublicKey(sshpk.parseKey(line, "ssh").toString("pkcs8")),
  };
}

export async function unlockPrivateKey(
  file: PrivateKeyFile,
  askPassphrase: AskPassphrase,
): Promise<SshPrivateKey> {
  const key = isLocked(file)
    ? loadLocked(file, await askPassphrase(file.name))
    : loadUnlocked(file);

  const encodedPublicKey = encodePublicKey(key);
  const type = readString(encodedPublicKey, 0).toString();
  if (!isSupportedType(type)) throw new UnsupportedKeyError(file.name);

  return { type, encodedPublicKey, key };
}

/**
 * OpenSSH keeps the public half readable in a locked key. Older PEM files
 * don't, so for those this returns undefined.
 */
export function peekPublicKey(file: PrivateKeyFile): Buffer | undefined {
  return readOpenSshHeader(file)?.encodedPublicKey;
}

function isLocked(file: PrivateKeyFile): boolean {
  const openSshHeader = readOpenSshHeader(file);
  return openSshHeader ? openSshHeader.cipher !== "none" : file.contents.includes("ENCRYPTED");
}

function loadLocked(file: PrivateKeyFile, passphrase: string): KeyObject {
  try {
    return loadKey(file, passphrase);
  } catch (error) {
    throw new WrongPassphraseError(file.name, { cause: error });
  }
}

function loadUnlocked(file: PrivateKeyFile): KeyObject {
  try {
    return loadKey(file);
  } catch (error) {
    throw new UnsupportedKeyError(file.name, { cause: error });
  }
}

// Node can't read the OpenSSH format. sshpk can read PEM too, but there it
// throws a wrong passphrase outside of the call, where it can't be caught.
function loadKey(file: PrivateKeyFile, passphrase?: string): KeyObject {
  if (!readOpenSshHeader(file)) {
    return createPrivateKey({ key: file.contents, passphrase });
  }
  const parsed = sshpk.parsePrivateKey(file.contents, "auto", { passphrase });
  return createPrivateKey(parsed.toString("pkcs8"));
}

function encodePublicKey(privateKey: KeyObject): Buffer {
  const pem = createPublicKey(privateKey).export({
    type: "spki",
    format: "pem",
  });
  return sshpk.parseKey(pem, "pem").toBuffer("rfc4253");
}

const OPENSSH_MAGIC = "openssh-key-v1\0";

function readOpenSshHeader(file: PrivateKeyFile) {
  const bytes = Buffer.from(file.contents.replace(/-----.*-----/g, ""), "base64");
  if (!bytes.toString("latin1").startsWith(OPENSSH_MAGIC)) return undefined;

  const cipher = readString(bytes, OPENSSH_MAGIC.length);
  const kdf = readString(bytes, endOf(cipher, bytes));
  const kdfOptions = readString(bytes, endOf(kdf, bytes));
  const keyCountLength = 4;
  const encodedPublicKey = readString(bytes, endOf(kdfOptions, bytes) + keyCountLength);

  return { cipher: cipher.toString(), encodedPublicKey };
}

function readString(bytes: Buffer, offset: number): Buffer {
  const start = offset + 4;
  return bytes.subarray(start, start + bytes.readUInt32BE(offset));
}

function endOf(part: Buffer, whole: Buffer): number {
  return part.byteOffset - whole.byteOffset + part.length;
}

function isSupportedType(type: string): type is SshKeyType {
  return type === "ssh-rsa" || type === "ssh-ed25519";
}
