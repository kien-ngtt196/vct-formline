# VCT Formline

An independent VALORANT Champions Tour explorer and fantasy tournament simulator. Compare teams and players across the 2021–2026 seasons, browse past events, and draft a roster to face historical Champions lineups.

**[Open the live app](https://vct-formline.vercel.app/)** · [Champions Simulator](https://vct-formline.vercel.app/#simulator) · [Project workflow](workflow.md)

[![VCT Formline homepage with links to the simulator and rankings](docs/screenshots/homepage.jpg)](https://vct-formline.vercel.app/)

## Explore the app

| Feature | What you can do |
| --- | --- |
| [Team rankings](https://vct-formline.vercel.app/#teams) | Compare season power, series records, regional and international finishes, and regional strength. |
| [Player rankings](https://vct-formline.vercel.app/#players) | Search players and inspect roles, agent picks, map stats, roster history, and tournament achievements. |
| [Tournament archive](https://vct-formline.vercel.app/#archive) | Filter imported Tier 1 events by season and circuit. |
| [Champions Simulator](https://vct-formline.vercel.app/#simulator) | Draft a team, play through a 16-team bracket, and watch tactical round replays. |
| [2027 roadmap](https://vct-formline.vercel.app/#watchlist) | Follow qualifiers across four regions and the path to Masters Seoul, Masters Valencia, and Champions Austin. |

[![Team standings with tournament placements and the scoring breakdown](docs/screenshots/team-rankings.jpg)](https://vct-formline.vercel.app/#teams)

### Champions Simulator

Draft a Duelist, Controller, Initiator, Sentinel, and Flex from historical player seasons. Choose a region and face historical Champions rosters in four groups followed by double-elimination playoffs.

Player cards show an overall rating and season substats. Your matches use a 2D round engine with trained movement policies, and background fixtures use a faster score model. The first map opens for playback as soon as its rounds are ready. The radar shows agent picks, weapons, shields, credits, utility, and Spike status. Series results include map scores and an MVP. [How Champions Simulator works](docs/champions-simulator.md)

[![Champions Simulator draft screen with role slots and player portraits](docs/screenshots/champions-simulator.jpg)](https://vct-formline.vercel.app/#simulator)

## Data and ranking methodology

The Python ingestion pipeline collects event, match, and player-map data from [VLR.gg](https://www.vlr.gg/). It stores normalized records in PostgreSQL. VCT Formline also tracks sourced roster tenures and match appearances.

- **Team power** combines international achievement (40%), regional achievement (15%), season results (20%), recent form (10%), in-game execution (10%), and opponent strength (5%).
- **Player power** combines sample-adjusted season performance (65 points), maps played (10), international performance (10), and verified tournament finishes (15). Players qualify after five maps.
- Rankings summarize imported results for the selected season. The public standings show up to 100 teams and 500 players per season.

The app uses Python, PostgreSQL, FastAPI, and vanilla JavaScript. Vercel serves production and the simulator runs in the browser.

## Run locally

Install Python and PostgreSQL. Use Node.js for the simulator tests. From the repository root, install dependencies, create a database, and copy the environment template. The commands below use PowerShell.

```powershell
python -m pip install -r requirements.txt
createdb -U postgres vct_db
Copy-Item .env.example .env
```

Set the PostgreSQL connection values in `.env`, then initialize the schema and start the app.

```powershell
python -m src.db.initialize
python -m src.web.app
```

Rankings and historical simulator rosters load after the first data import. The local Tactical Lab can run a seeded 5v5 map from bundled checkpoints without the historical roster database. [Open the local app](http://127.0.0.1:8000/) · [Open the local Tactical Lab](http://127.0.0.1:8000/#skirmish)

### Import or refresh data

```powershell
python -m src.scraper.main
python -m src.db.import_vlr
python -m src.db.sync_vlr_profiles --historical-events
```

The default scrape starts on January 1 of the current UTC year and writes snapshots to `data/raw/`. The historical backfill imports each event as it finishes and skips matches that already have player-map stats.

```powershell
python -m src.scraper.main --backfill --since 2021-01-01 --through-year 2026
```

### Verify changes

```powershell
python -m unittest discover -s tests -v
node tests/test_simulator_smokes.cjs
node tests/test_simulator_skirmish.cjs
```

## Deployment

GitHub’s `main` branch deploys to Vercel as a FastAPI project. It uses the hosted PostgreSQL connection configured in `DATABASE_URL`. The build runs `python -m src.web.precompute` to generate the draft, homepage leaders, rankings and tournament archive for 2021–2026. Redeploy after importing data to refresh these files. A failed production export stops publication. Verify `/api/health` and `/snapshots/simulator.json` after deployment. The Tactical Lab is available in the local app. [Project workflow and database setup](workflow.md)

VCT Formline is independent and unaffiliated with Riot Games. The screenshots show the public site and draft screen.
