import type { SshPrivateKey, SshPublicKey } from "./ssh-keys.ts";

/** The random key that encrypts one file, encrypted to one person's SSH key. */
export interface WrappedFileKey {
  /** Extra values the unwrapping side needs, written next to the key. */
  args: string[];
  body: Uint8Array;
}

/** How one type of SSH key encrypts and decrypts a file key. */
export interface FileKeyWrapper {
  wrap(fileKey: Uint8Array, publicKey: SshPublicKey): WrappedFileKey;
  unwrap(wrapped: WrappedFileKey, privateKey: SshPrivateKey): Uint8Array;
}
