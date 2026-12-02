# VCT Formline workflow

VCT Formline imports VLR event and match data into PostgreSQL. The web API serves rankings, profiles, events, and the historical roster catalog for the browser simulator.

## Current system

```text
VLR.gg event and match pages
    -> scraper snapshots in data/raw/
    -> importer and PostgreSQL schema migrations
    -> normalized matches, maps, stats and roster evidence in PostgreSQL
    -> FastAPI on Vercel or the local Python HTTP server
    -> rankings, profiles, archive, roadmap and Champions draft catalog

Browser simulator
    -> historical roster catalog, radar terrain and trained map checkpoints
    -> simulated rounds, series results, bracket progression and replays
```

The scraper uses VLR.gg's `tier=60` event listing, stores that source scope as
`tier1`, and accepts a UTC `--since YYYY-MM-DD` cutoff. Its default is the
beginning of the current UTC year. Requests are retried with bounded backoff;
normal request spacing is intentionally slow to avoid hammering the source.
Review VLR.gg's terms and be considerate of its service before changing the
request rate or running frequent scrapes.

## Data model

| Entity | Purpose |
|---|---|
| `seasons` | Season name and optional numeric year. |
| `teams`, `team_aliases` | Canonical team identity, source/logo URLs, and scraped names. |
| `players`, `player_aliases` | Canonical player identity, VLR profile/image URLs, nationality, and scraped names. |
| `tournaments` | VLR event, tier, season, status, source URL, and available schedule metadata. |
| `matches` | Match-level participants, status, scores, date, and event. Scheduled matches can have no result. |
| `maps`, `games` | Map-level match scores. |
| `player_stats` | Per-player, per-map performance, linked to the game/team/player. |
| `match_players` | Dated evidence that a player appeared for a team in a particular match. This is not a contract or current-roster claim. |
| `roster_memberships` | Separate, source-backed roster tenure with start/end dates, verification status, and evidence URL. |
| `ingestion_runs` | Input snapshot and completion metadata for each import. |
| `schema_migrations` | Applied SQL migration versions. |

Roster movement must be represented by closing the old sourced membership with
an end date and recording the new membership with its own start date and source.
Keep `status` and `source` explicit. Match appearances alone belong in
`match_players`; they must not be used to assert that a player is currently
signed to that team. Do not invent dates when an announcement gives no effective
date—leave them null and preserve the source URL/notes.

The importer maps VLR's abbreviated player team tags to full match participants
only when the source's ten-player rows form two consistent groups of five in
match-header order. Ambiguous groupings are left unresolved rather than guessed.
Team tags and full names are canonicalized to one team identity (for example,
`PRX`/`Paper Rex` and `NS`/`Nongshim RedForce`); searches are case-insensitive.
The canonical team alias migration also consolidates previously split records
and reattaches their match, player-stat, appearance, and roster references.

Database changes go in a new ordered SQL file under `src/db/migrations/`.
Back up a database before applying a migration to a database with valuable
existing data. Do not edit an already-applied migration.

## Normal operating workflow

Run commands from the repository root in PowerShell.

1. Copy `.env.example` to `.env` and set the local PostgreSQL connection
   values there. `.env` is ignored by Git and loaded automatically; keep real
   credentials out of tracked files and chat.
2. Initialize or advance the schema:

   ```powershell
   python -m src.db.initialize
   ```

3. Scrape tier-one data. Use the current year for the first import, then set the
   cutoff to the last successfully imported date for a smaller refresh:

   ```powershell
   python -m src.scraper.main
   ```

   For an incremental refresh, use the last successfully imported date, such
   as `python -m src.scraper.main --since 2026-09-22`.

4. Inspect the printed snapshot path and check that its events are the intended
   tier. Do not overwrite or hand-edit the raw snapshot.
5. Import the newest snapshot, or choose one explicitly:

   ```powershell
   python -m src.db.import_vlr
   python -m src.db.import_vlr --input data/raw/events_YYYYMMDDTHHMMSSZ.json
   ```

   Imports use upserts, so rerunning the same snapshot should not duplicate
   events, matches, maps, or player rows.
6. Refresh VLR profile metadata. The default scope is 2026. Use
   `--historical-events` to include imported historical events. This also stores event prize-pool text and source-listed
   team notes, checks current VLR team-page rosters, and downloads supported
   team/player images into `src/web/static/assets/`:

   ```powershell
   python -m src.db.sync_vlr_profiles
   ```

   Use `--no-download` to refresh metadata without downloading image files.
   The command makes paced requests to VLR and can take several minutes.
   Event-page roster entries remain unverified historical evidence; current
   roster listings are sourced from VLR team profiles and are not contractual
   claims. Placement notes are shown as listed by VLR, not inferred final
   placements. Event prize pools are not team-specific prize payouts.
7. Run validation:

   ```powershell
   python -m unittest discover -s tests -v
   node tests/test_simulator_smokes.cjs
   node tests/test_simulator_skirmish.cjs
   ```

8. Start the local web app. Check search, rankings, profiles, the archive,
   the 2027 roadmap, and the simulator draft.

   ```powershell
   python -m src.web.app
   ```

   Open `http://127.0.0.1:8000`. If the database is not configured, the page
   remains viewable and the API reports the connection/configuration error.

## Search and player presentation

- Search is limited to imported tier-one data and aliases.
- Player cards show VLR-sourced images when the profile image URL is available,
  recent map-level stats, and season Power calculated by Formline.
- A player's most recently observed team is not treated as a confirmed roster.
- External player images/profile links are restricted in the UI to VLR-owned
  hostnames. A missing or blocked image gets a neutral fallback.

## Global team ranking

Rankings use completed Tier 1 matches from the selected season. International
achievement contributes 40%, regional achievement 15%, season match results 20%,
recent form 10%, in-game execution 10%, and opponent strength 5%.

For each international event, a winner, runner-up, top-four finisher, top-eight
finisher, or other confirmed participant earns 36/29/22/14/8 points at Champions
and 22/17/13/8/4 at Masters. The denominator is the sum of maximum points across
the season's international calendar. Regional placements earn 10/7/4/2 points
for the same placement bands and the best three finishes count against a
30-point maximum. Published final standings are the primary source. A unique
completed regional grand final can establish first and second place. Group
seeds are excluded from placement scoring.

Match results, execution and opponent strength use event multipliers of
Champions 3×, Masters 2×, and regional 1×. A draw is half a win. Recent form
uses up to five matches with additional recency weights from 5 down to 1.
Season win rate and recent form are pulled toward 50% using priors of five and
three actual series respectively. Execution blends map wins (40%), round share
(40%) and kills divided by kills plus deaths (20%).

Team scores display earned points out of 100. Coverage may be partial during the backfill, and
missing finishes receive only verified participation credit where applicable.

## Global player ranking

Players qualify with at least five maps in the selected season. The table shows up to 500 players. The score adds four components.

| Component | Maximum | Calculation |
| --- | ---: | --- |
| Season performance | 65 | Weighted rating, ACS, KAST, ADR and kill share. Smaller samples are pulled toward the season baseline with a 20-map prior. |
| Maps played | 10 | Scales with actual maps up to 60. |
| International performance | 10 | Weighted international rating, capped at 1.25 and adjusted with a six-map sample prior. |
| Verified tournament finishes | 15 | The best three event finishes, weighted by event type and the player's participation. |

The season performance blend uses rating (35%), ACS (25%), KAST (20%), ADR (10%), and kill share (10%). Regional, Masters and Champions maps have separate weights. Recognizable bracket matches receive higher weights. [Ranking implementation](src/analytics/power.py)

## Archive and 2027 schedule

The archive filters imported Tier 1 events by season and circuit. The 2027 roadmap follows the four regions and the progression from qualifiers to regional cups and global events. The database stores season labels separately from calendar dates, so a qualifier played in 2026 can belong to the 2027 season.

## Simulator and deployment

Chromium and other modern browsers run the tactical engine client-side. The Vercel deployment uses `app.py` as the FastAPI entry point. Both servers share `src/web/app.py` for static files and APIs. The homepage and scripts are served as UTF-8.

- Check database connectivity at `/api/health`.
- Check the historical roster catalog at `/api/simulator`.
- Open `/#simulator` on the public site and verify that the roster draft loads.
- Use `/#skirmish` in the local app to test a standalone seeded map. The production HTML omits that route.

[Simulator architecture and checkpoints](docs/champions-simulator.md)

## Data quality checklist

- Match date is UTC and comes from the source.
- A scheduled match without a result is never included in the power index.
- Player map stats are not accidentally described as match-level stats.
- Team/player aliases point to stable identities; avoid merging same-name
  players without supporting evidence.
- Observed match participation and verified roster membership remain separate.
- Every manual roster/date claim keeps a source URL, status, and notes.
- A new import updates existing VLR IDs without losing the source snapshot.
