import { constants, type KeyObject, privateDecrypt, publicEncrypt } from "node:crypto";
import type { FileKeyWrapper } from "./file-key.ts";

const LABEL = Buffer.from("age-encryption.org/v1/ssh-rsa");

export const rsa: FileKeyWrapper = {
  wrap: (fileKey, publicKey) => ({
    args: [],
    body: publicEncrypt(oaep(publicKey.key), fileKey),
  }),
  unwrap: (wrapped, privateKey) => privateDecrypt(oaep(privateKey.key), wrapped.body),
};

function oaep(key: KeyObject) {
  return {
    key,
    padding: constants.RSA_PKCS1_OAEP_PADDING,
    oaepHash: "sha256",
    oaepLabel: LABEL,
  };
}
