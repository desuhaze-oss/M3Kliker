# M3Kliker v0.2: multiplayer backend prototype

## Status
This is an **opt-in backend foundation**, NOT a production-ready multiplayer release. It does not provide a login UI, multiplayer synchronization, game-state authority, or anti-cheat. Client-supplied snapshots are not trusted enough for public competitive play. Do not expose the API publicly without server-side validation of game actions and additional security review.

## Installation (GitHub Desktop branch feature/multiplayer-v02)
1. Verify GitHub Desktop shows `feature/multiplayer-v02` and a clean working tree.
2. Back up the project and MariaDB database. Copy files from this ZIP into the repository, preserving directories. `server/index.js` is the only existing file replaced; compare its diff before committing.
3. Keep `MULTIPLAYER_ENABLED` unset (default off). Existing `/api/profile`, JSON fallback, and `player_profile`/`player_items` remain unchanged.
4. On a **development database only**, apply `server/migrations/002_multiplayer.sql` manually with MariaDB CLI or DB administrator. This migration is additive, with no import of singleplayer data. Do not run it against production without backup and review.
5. Run `node tests/multiplayer-auth.test.js` and existing `npm test` in your local project after installing dependencies.
6. For local testing only, set `MULTIPLAYER_ENABLED=true` and restart the server. Do not deploy.

## API (JSON, same-origin)
- `POST /api/mp/register` `{ "username":"player1", "password":"12+ characters" }`
- `POST /api/mp/login` same payload
- `POST /api/mp/logout` authenticated
- `GET /api/mp/characters` authenticated
- `POST /api/mp/characters` `{ "name":"Warrior", "classId":"warrior" }` authenticated
- `GET /api/mp/characters/:id` authenticated, owner only
- `PUT /api/mp/characters/:id/progress` `{ "revision":0, "snapshot":{"character":{"stats":{},"bag":[]}} }` authenticated, owner only

Sessions are opaque random tokens stored as SHA-256 hashes in MariaDB; cookie is HttpOnly and SameSite=Strict. HTTPS must be used when deploying. Progress uses an optimistic revision to reject stale writes. A maximum of five characters per account is intended, but the count check is not transactionally race-safe yet. Registration/login rate limiting is per process and is not a distributed defense.

## Migration and compatibility
No automatic migration from singleplayer. Singleplayer uses fixed `player_profile.id=1` and `server/data/profile.json`; these are deliberately left alone. A future import tool should require explicit account selection, dry-run, backup, and conflict handling. Existing 3D assets, Metin2 SQL imports, and client logic are untouched.

## Remaining before public launch
- Implement server-authoritative gameplay and validate state transitions and inventory changes.
- Add a login/character-selection frontend and explicit singleplayer-to-multiplayer import.
- Add integration tests against a disposable MariaDB and concurrent writes.
- Add persistent/distributed rate limits, account recovery, session cleanup, CSRF policy review, HTTPS reverse-proxy configuration, and observability.
