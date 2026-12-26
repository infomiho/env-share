# env-share

CLI that shares a `.env` file through git, encrypted to SSH keys in the [age](https://github.com/FiloSottile/age) format. Published as `@infomiho/env-share`.

## Structure

- `src/cli.ts`: file paths, finding private keys, the passphrase prompt and messages.
- `src/shared-file/`: `pull` and `push`. Backups and the check for outdated copies.
- `src/ssh-encryption/`: `encrypt` and `decrypt`. Adds SSH key support to the `age-encryption` library.

Import a folder only through its `index.ts`. Each part uses only the ones below it.

## Development

```bash
mise install
npm install
npm test
npm run typecheck
npm run check
```

`__fixtures__/message.age` was made by the real `age`. Tests also need the `age` command, which `mise` installs.

## Releasing

Automated with Release Please. Use conventional commits on `main`:

- `fix: description` for a patch
- `feat: description` for a minor
- `feat!: description` for a major

The bot opens a release PR. Merging it publishes to npm with trusted publishing.
