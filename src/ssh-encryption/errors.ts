export class UnsupportedKeyError extends Error {
  constructor(key: string, options?: ErrorOptions) {
    super(`Only RSA and Ed25519 SSH keys are supported: ${key}`, options);
  }
}

export class WrongPassphraseError extends Error {
  constructor(keyName: string, options?: ErrorOptions) {
    super(`Wrong passphrase for ${keyName}`, options);
  }
}

export class NoPublicKeysError extends Error {
  constructor() {
    super("There are no public keys to encrypt to");
  }
}

export class NoMatchingKeyError extends Error {
  constructor() {
    super("The file is not encrypted to any of your keys");
  }
}
