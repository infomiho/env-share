import type { KeyObject } from "node:crypto";
import { chacha20poly1305 } from "@noble/ciphers/chacha.js";
import { ed25519 as curve, x25519 } from "@noble/curves/ed25519.js";
import { hkdf } from "@noble/hashes/hkdf.js";
import { sha256 } from "@noble/hashes/sha2.js";
import { decodeBase64, encodeBase64 } from "./base64.ts";
import type { FileKeyWrapper } from "./file-key.ts";

const LABEL = Buffer.from("age-encryption.org/v1/ssh-ed25519");

// Fixed by the age format. It's safe because every wrapping key is used once.
const NONCE = new Uint8Array(12);

export const ed25519: FileKeyWrapper = {
  wrap(fileKey, publicKey) {
    const recipientShare = curve.utils.toMontgomery(rawPublicKey(publicKey.key));
    const ephemeral = x25519.keygen();
    const sharedSecret = bindToSshKey(
      x25519.getSharedSecret(ephemeral.secretKey, recipientShare),
      publicKey.encoded,
    );
    const wrappingKey = deriveWrappingKey(sharedSecret, ephemeral.publicKey, recipientShare);

    return {
      args: [encodeBase64(ephemeral.publicKey)],
      body: chacha20poly1305(wrappingKey, NONCE).encrypt(fileKey),
    };
  },

  unwrap(wrapped, privateKey) {
    const secret = curve.utils.toMontgomerySecret(rawPrivateKey(privateKey.key));
    const ephemeralShare = decodeBase64(wrapped.args[0] ?? "");
    const sharedSecret = bindToSshKey(
      x25519.getSharedSecret(secret, ephemeralShare),
      privateKey.encodedPublicKey,
    );
    const wrappingKey = deriveWrappingKey(
      sharedSecret,
      ephemeralShare,
      x25519.getPublicKey(secret),
    );

    return chacha20poly1305(wrappingKey, NONCE).decrypt(wrapped.body);
  },
};

function bindToSshKey(sharedSecret: Uint8Array, encodedPublicKey: Buffer) {
  const tweak = hkdf(sha256, new Uint8Array(), encodedPublicKey, LABEL, 32);
  return x25519.getSharedSecret(tweak, sharedSecret);
}

function deriveWrappingKey(
  sharedSecret: Uint8Array,
  ephemeralShare: Uint8Array,
  recipientShare: Uint8Array,
) {
  const salt = Buffer.concat([ephemeralShare, recipientShare]);
  return hkdf(sha256, sharedSecret, salt, LABEL, 32);
}

function rawPublicKey(key: KeyObject): Uint8Array {
  return Buffer.from(key.export({ format: "jwk" }).x!, "base64url");
}

function rawPrivateKey(key: KeyObject): Uint8Array {
  return Buffer.from(key.export({ format: "jwk" }).d!, "base64url");
}
