# env-share

Share a `.env` file through git, encrypted to your team's SSH keys. No server, no accounts.

## Set up

List who can decrypt. GitHub serves everyone's public keys:

```bash
mkdir secrets
curl https://github.com/octocat.keys >> secrets/recipients
```

Keep the plaintext files out of git:

```
.env
.env.backup
.env.last-pulled
```

Encrypt `.env` and commit the `secrets` folder:

```bash
npx @infomiho/env-share push
```

## Use

Run these from the project root:

```bash
npx @infomiho/env-share pull   # secrets/env.age -> .env
npx @infomiho/env-share push   # .env -> secrets/env.age, then commit it
```

- `pull` keeps a `.env` that differs as `.env.backup`.
- `push` stops if `secrets/env.age` changed since your last pull.

## Keys

It decrypts with `~/.ssh/id_ed25519` or `~/.ssh/id_rsa`. Set `SSH_KEY` to use another private key file.

RSA and Ed25519 keys work, with or without a passphrase. Hardware keys (`sk-ssh-...`) and other types don't, so leave them out of `secrets/recipients`. Private keys that live only in an SSH agent don't work either.

## Change who has access

- To add someone, `pull`, add their public key to `secrets/recipients` and `push`.
- To remove someone, `pull`, remove their key, replace the secrets in `.env` with new ones and `push`. They can still decrypt older commits, so turn off the old secrets too.

## Format

`secrets/env.age` is a regular [age](https://github.com/FiloSottile/age) file:

```bash
age -d -i ~/.ssh/id_ed25519 secrets/env.age
```
