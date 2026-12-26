# Changelog

## [1.0.0](https://github.com/infomiho/env-share/compare/env-share-v0.7.0...env-share-v1.0.0) (2026-12-26)


### ⚠ BREAKING CHANGES

* share .env through git with SSH keys instead of a server

### Features

* share .env through git with SSH keys instead of a server ([bd83952](https://github.com/infomiho/env-share/commit/bd8395220683707b8b6476f792ee314b6feaec48))

## [0.7.0](https://github.com/infomiho/env-share/compare/env-share-v0.6.0...env-share-v0.7.0) (2026-02-25)


### Features

* add members provision-keys command and pending member UX ([7422119](https://github.com/infomiho/env-share/commit/7422119d4034b7881824999ca0131a5f08267bbf))
* store server URL per project and support multi-server tokens ([d8d5449](https://github.com/infomiho/env-share/commit/d8d5449b3d7765944817ee6c92f32b32afd17dd7))

## [0.6.0](https://github.com/infomiho/env-share/compare/env-share-v0.5.0...env-share-v0.6.0) (2026-02-25)


### Features

* add unit tests with vitest and refactor server for testability ([3bc0840](https://github.com/infomiho/env-share/commit/3bc08401b6206e1390075c99e96974fbf06ec8cd))
* set up Biome for linting and formatting across the monorepo ([2f28759](https://github.com/infomiho/env-share/commit/2f28759760668a6bb7ec4197672cb01a18794649))
* support pending members for users who haven't logged in yet ([1d42541](https://github.com/infomiho/env-share/commit/1d42541c234d5d7713db1f04e9ec9b6994ca5b89))

## [0.5.0](https://github.com/infomiho/env-share/compare/env-share-v0.4.1...env-share-v0.5.0) (2026-02-25)


### Features

* refactor middleware to proper Hono handlers and extract Terminal component ([767e022](https://github.com/infomiho/env-share/commit/767e022615096043703fc299a74aaa442047462b))

## [0.4.1](https://github.com/infomiho/env-share/compare/env-share-v0.4.0...env-share-v0.4.1) (2026-02-24)


### Bug Fixes

* always upload public key on login and handle CLI errors gracefully ([156e36e](https://github.com/infomiho/env-share/commit/156e36e7e61059ea014f4f4f613daf8f7c1f2e3d))

## [0.4.0](https://github.com/infomiho/env-share/compare/env-share-v0.3.0...env-share-v0.4.0) (2026-02-24)


### Features

* add file versioning, history, delete, and update docs ([f374fd5](https://github.com/infomiho/env-share/commit/f374fd56176b2e2803d0f52af6b6837e75f7998d))

## [0.3.0](https://github.com/infomiho/env-share/compare/env-share-v0.2.0...env-share-v0.3.0) (2026-02-24)


### Features

* add spinners to CLI commands for visual feedback ([fc7887c](https://github.com/infomiho/env-share/commit/fc7887c829693cd2c6a38bbb3fcca23ffeded906))

## [0.2.0](https://github.com/infomiho/env-share/compare/env-share-v0.1.0...env-share-v0.2.0) (2026-02-24)


### Features

* add package description and repository metadata ([6fed056](https://github.com/infomiho/env-share/commit/6fed056ed80cc5ef9f055ea254cc2efc2d24fee2))
