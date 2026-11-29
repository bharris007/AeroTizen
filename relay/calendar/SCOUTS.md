# Scouts progress API

Huck and Jonah's Cub Scout progress is served by the existing calendar relay,
[aerotizen-cal.vercel.app](https://aerotizen-cal.vercel.app), not a second Vercel
project. That project already has a private Blob store (`BLOB_READ_WRITE_TOKEN`).
Scouts progress and pins are two more JSON documents in that store,
`scouts/progress.json` and `scouts/pins.json`. They do not expire, and they sit
beside the calendar's `pairings/` and `accounts/` paths.

A separate project would need its own Blob store and its own deploy for two small
documents that change about once a day. The handlers live in `lib/scouts.js` and
do not read calendar tokens.

The TV reads `GET /api/scouts`. A daily sync writes progress with `SCOUTS_SYNC_SECRET`.
The TV writes pins with `SCOUTS_PINS_TOKEN`. Those are different secrets, so the
sync job cannot change pins and the TV cannot replace progress.

## Endpoints

| Method | Path                   | Auth                         | Body                                   |
| ------ | ---------------------- | ---------------------------- | -------------------------------------- |
| `GET`  | `/api/scouts`          | none                         | full state: `progress`, `pins`, `sync` |
| `GET`  | `/api/scouts/sync`     | none                         | `{ syncedAt, status }`                 |
| `PUT`  | `/api/scouts/progress` | `Bearer $SCOUTS_SYNC_SECRET` | progress document                      |
| `GET`  | `/api/scouts/pins`     | none                         | pins document                          |
| `PUT`  | `/api/scouts/pins`     | `Bearer $SCOUTS_PINS_TOKEN`  | pins document                          |

`sync.status` is `seed` until the first successful progress write, then `ok`, or
`partial` when the sync sends `syncStatus: "partial"`. `syncedAt` is set by the
server. Public reads are intentional: the payload is first names and badge progress.

Until a progress document has been stored, `GET /api/scouts` returns the seed in
`data/scouts-seed.json`. An explicit pins write replaces the seed pins, including
a write that clears them. Missing blobs fall back to the seed.

## Payload

The schema is `schema/scouts-progress.schema.json`. It follows the Scoutbook
responses observed in DevTools:

- adventures: `adventureId`, `adventureName`, `rankId`, `isRequired`, `sortOrder`,
  `imageUrl`, `percentCompleted` (0–1), `status` (`Started`, `Completed`, `Awarded`),
  `dateCompleted`, `markedDateCompleted`, `leaderApprovedDate`, `awarded`, `awardedDate`
- ranks: the same percent and status, plus `awardedDate` and `electivesRequired`
  (defaults to 2)
- requirements: `requirementId`, `listNumber`, `requirementNumber`, `requirementName`,
  `sortOrder`, `isCompleted`, `status`, `dateCompleted`, `leaderApprovedDate`

The sync can fill this from page text, so the handler is tolerant:

- `percentCompleted` may be `0.88`, `88` or `"88%"`.
- Status words are case-insensitive (`not started`, `in progress`, `approved`).
- `adventureId` and `youthId` may be numbers. They are stored as strings. Pins use
  those strings.
- Requirements may be omitted. `requirementsHidden: true`, or a requirement with
  `placeholder: true`, means the real text is hidden (Archery). The TV shows a
  placeholder instead of invented requirements.
- Unknown fields are dropped. A payload with no usable youth is rejected.

Ranks are oldest first. The TV shows the first rank that is not awarded, so a
completed rank moves on to the next one in the list. Seed adventure ids such as
`aol-citizenship` stand in until the sync sends the Scoutbook id. Pins that were
seeded use the known numeric ids (`154`, `160`, `118`).

```json
{
  "youth": [
    {
      "youthId": "14440047",
      "firstName": "Huck",
      "ranks": [
        {
          "rankId": "arrow-of-light",
          "rankName": "Arrow of Light",
          "percentCompleted": 0.25,
          "status": "Started",
          "electivesRequired": 2,
          "adventures": [
            {
              "adventureId": "151",
              "adventureName": "Bobcat (AOL)",
              "isRequired": true,
              "sortOrder": 1,
              "percentCompleted": 0.88,
              "status": "Started"
            }
          ]
        }
      ]
    }
  ]
}
```

Pins are not capped. A rank still asks for two electives; that number is not a limit on how many the TV can pin. The relay used to keep only the first 40 ids. Deploy this change with the Vercel CLI before the TV can save more than that (`cd relay/calendar && vercel deploy --prod`). The launcher build does not deploy the relay.

Pins:

```json
{
  "schemaVersion": 1,
  "youth": [
    { "youthId": "14440047", "adventureIds": ["154", "160"] },
    { "youthId": "14440049", "adventureIds": ["118"] }
  ]
}
```

## Deploy

From `relay/calendar`, linked to the existing `aerotizen-cal` project (team
`bryan-1089's projects`):

```sh
vercel link
vercel env add SCOUTS_SYNC_SECRET production
vercel env add SCOUTS_PINS_TOKEN production
vercel deploy --prod
```

`BLOB_READ_WRITE_TOKEN` is already set by the connected Blob store. Do not create
a second store. Generate both secrets as long random strings. The sync secret
stays with the bot that writes progress. The pins token is baked into the TV
build, below.

```sh
curl -sS -X PUT https://aerotizen-cal.vercel.app/api/scouts/progress \
  -H "Authorization: Bearer $SCOUTS_SYNC_SECRET" \
  -H "Content-Type: application/json" \
  --data @progress.json
```

Check the result with `curl -sS https://aerotizen-cal.vercel.app/api/scouts/sync`.

## Install the launcher on the TV

Build the widget from the repository root, then install it the same way as any
other local launcher build ([manage installation](../../docs/manage-installation.md)):

The pins token is compiled into the widget, so nobody has to type it with the
remote. `npm run build` reads it from the `SCOUTS_PINS_TOKEN` environment
variable, or, if that is unset, from a gitignored `scouts.local.json` in the
repository root:

```json
{ "pinsToken": "the same value as SCOUTS_PINS_TOKEN" }
```

The environment variable wins when both are set. A missing file and an empty
variable leave the token blank, and pin changes then stay on the TV until one
is provided. Do not commit `scouts.local.json`.

```sh
# either of these, then build
export SCOUTS_PINS_TOKEN="the relay's pins token"
# or: printf '%s\n' '{ "pinsToken": "the relay pins token" }' > scouts.local.json
npm run build
aerotizen discover
aerotizen --tv 192.168.4.150 install ./dist/launcher
```

`npm run build` writes the launcher to `dist/launcher`. `aerotizen install` signs
that folder into a `.wgt` and installs it. `aerotizen discover` finds the TV on
the LAN. Bryan's Q60B is currently `192.168.4.150`. `192.168.4.76` is stale, so
prefer whatever `discover` prints if the address has moved again.

The TV's default API address is `https://aerotizen-cal.vercel.app`. It caches the
last good state, so the seed still shows before the first sync and while the TV
is offline. The last sync time is on the Scouts screen. **Data source** (OK on
the bottom row) is an override: it starts filled with the token from the build.
Change it to use a different token. Clear it and press Back to return to the
token that was built in.
