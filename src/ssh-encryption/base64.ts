/** Base64 without padding, as the age format writes it. */
export function encodeBase64(bytes: Uint8Array): string {
  return Buffer.from(bytes).toString("base64").replace(/=+$/, "");
}

export function decodeBase64(text: string): Uint8Array {
  return Buffer.from(text, "base64");
}
