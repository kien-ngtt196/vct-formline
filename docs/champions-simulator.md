# Champions Simulator

[Play Champions Simulator](https://vct-formline.vercel.app/#simulator)

## Draft and bracket

Choose five historical player seasons across Duelist, Controller, Initiator, Sentinel, and Flex. The selected region places your team into a 16-team field with historical Champions rosters. Four groups feed eight teams into double-elimination playoffs. Most series are best of three. The lower final and grand final are best of five.

Draft cards summarize player seasons with overall ratings, rarity tiers, and substats for fragging, aim, big-stage performance, support, consistency, and IGL. Season Power supplies a separate skill value for the round engine. Historical rating and ACS estimate skill when a season Power score is unavailable. The round engine uses that skill when prioritizing eligible shots. Range, visibility, equipment, and seeded reaction variation also affect engagements. [Catalog and skill calculation](../src/analytics/simulator.py)

## Round engine and replay

The browser runs your matches with the shared 2D engine and loads a trained checkpoint for each map. The live tournament catalog uses Abyss, Ascent, Haven, Lotus, Split, Summit, and Sunset. Simulated rounds determine the map score and player stats. Playback starts when each map finishes simulating. Other bracket fixtures use a seeded score model so they can advance quickly.

The engine tracks movement and line of sight, weapons and shields, credits, utility charges, site pressure, plants, and defuses. Surviving players can retain equipment between eligible rounds. The replay places the rosters and equipment beside the radar and displays the round score, clock, and Spike status above it. The simulation uses simplified combat and utility geometry. Its match results and MVPs are fictional.

| Source | Responsibility |
| --- | --- |
| [Tournament engine](../src/web/static/simulator-engine.js) | Draft, agent assignment, bracket, series results, and player stats |
| [Shared map runner](../src/web/static/assets/simulator-skirmish.js) | Seeded round loop, side swaps, overtime, and recorded outcomes |
| [Bot policy](../src/web/static/assets/skirmish-policy.js) | Chooses whether each bot holds, advances, or hurries |
| [Movement and visibility](../src/web/static/assets/simulator-movement.js) | Terrain, routes, sight cones, movement, and contact checks |
| [Combat, economy, and utility](../src/web/static/assets/simulator-utility.js) | Purchases, cast rules, fight resolution, and Spike objectives |
| [Smoke placement](simulator-smokes.md) | Site and choke targets, smoke footprints, and timing |
| [Smoke training results](tactical-lab-smoke-training.md) | Baseline and challenger results for 28 sites across 13 maps |

## Local Tactical Lab

Start the local app with `python -m src.web.app` and open the 5v5 Lab. You can draft two agent lineups, choose a map and tactics, set a replay seed, inspect recorded bot decisions, and export the simulation as JSON. The Lab exposes all 13 bundled maps. The same setup, engine version, and checkpoint reproduce the same seeded match. [Open the local Lab](http://127.0.0.1:8000/#skirmish)
