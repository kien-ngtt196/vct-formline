# VALORANT fundamentals and the Tactical Lab

See the [tactical playbook](tactical-lab-rule-based-bots.md), [trained bot weights](tactical-lab-trained-weights.md), [simulation engine](tactical-lab-engine.md), and [Sunset tactic benchmark](tactical-lab-sunset-benchmark.md).

The 5v5 Lab runs single-map matches with drafted agents and utility on the thirteen maps in the supplied tactical references. Two fixed teams of five numbered bots move, shoot, plant, and defuse. The wider rules below document VALORANT fundamentals and mechanics the Champions Simulator can use.

## How a competitive round works

- Teams start with five players each. Attackers carry the Spike and must eliminate the defenders or plant and defend it. Defenders can win before the plant by eliminating the attackers or running down the clock. After the plant they must defuse, even if every attacker is dead.
- Teams switch sides after 12 rounds. Regulation ends at 13 wins. At 12–12, competitive overtime alternates sides and requires a two-round lead. The lab stops at a draw if it reaches 30–30.
- Buy barriers restrict movement before the round begins. In standard play, opening buy phases last 45 seconds and most later ones last 30. After the barriers fall, the attack has 100 seconds to plant. The plant takes four seconds. Once planted, the Spike has a 45-second fuse. A full defuse takes seven seconds, with a checkpoint at halfway in the game.
- A player ordinarily has one life each round. Some abilities can change that. Visibility depends on map geometry, height, doors, and utility. Sound, pings, and teammate calls also inform decisions. An observer sees much more than an individual player.

Sources: [Riot beginner’s guide](https://playvalorant.com/en-gb/news/announcements/beginners-guide/), [Riot overtime rules](https://playvalorant.com/en-gb/news/game-updates/valorant-patch-notes-1-03/), [Spike timing](https://wiki.playvalorant.com/en-us/Spike).

## Credits, weapons, and shields

| Rule | Credits |
| --- | ---: |
| First round of each half | 800 |
| Competitive overtime, each round | 5,000 |
| Round win | 3,000 |
| First, second, and later consecutive loss | 1,900 / 2,400 / 2,900 |
| Elimination | 200 to the player |
| Spike plant | 300 to each attacker |
| Maximum credits | 9,000 |

Losing attackers who survive without planting and losing defenders who survive a detonation receive the reduced 1,000 credit round award. Survivors keep weapons and remaining shields. Unused purchased ability charges carry over even after death until a half or overtime reset. Most signatures provide a fresh minimum charge each round. Cooldown-generated charges are temporary. The Lab carries shield type and does not model remaining armor value. Each bot budgets for utility from its drafted kit.

An eco preserves money. A half-buy spends part of it. A force-buy spends available credits despite a weak buy. A bonus typically keeps cheaper weapons from a prior win. The lab labels five Phantom/Vandal loadouts a full buy regardless of cash.

Sidearms are inexpensive. SMGs and shotguns reward close engagements. Rifles are general-purpose, precision rifles and snipers reward sightlines, and machine guns can hold sustained fire. Economy examples include Ghost 500, Sheriff 800, Stinger 1,100, Spectre 1,600, Bulldog 2,050, Phantom and Vandal 2,900, and Operator 4,700. Light, regen, and heavy shields cost 400, 650, and 1,000. In the lab, rifles and armor influence duel priority, and cheaper primaries help at close range. The model does not simulate individual bullets, spread, damage falloff, recoil, wall penetration, shield damage, teammate drops, or weapon pickups.

Sources: [Riot’s arsenal](https://playvalorant.com/en-us/arsenal/), [credits and price table](https://wiki.playvalorant.com/en-us/Credits), [Riot’s save rewards](https://playvalorant.com/en-gb/news/game-updates/valorant-patch-notes-1-11/), [Riot’s signature charge rules](https://playvalorant.com/en-us/news/game-updates/valorant-patch-notes-3-0/).

## Agent roles and decisions

| Role | Common task | How to coordinate |
| --- | --- | --- |
| Duelist | Make first contact and take space | Enter with a flash, clear, or smoke in place and a teammate ready to trade. |
| Initiator | Reveal, clear, flash, or disrupt | Scout a reachable angle before the entry. A drone or Trailblazer needs its caster to stay back and a route it can travel. |
| Controller | Divide sightlines | Put the edge of a dome at the doorway on the enemy side. Smoke hostile rotation lanes on a hit, or Main on defense when there is pressure. Save some utility for the next action. |
| Sentinel | Anchor, watch flanks, or delay pushes | Set traps where a route meets a choke or crosses a useful sightline. Hold site until there is a reason to rotate. |

Agents have different cast ranges, charge limits, prices, cooldowns, placement methods, and effect durations. A smoke, flash, area denial, reveal, deployable, mobility ability, and ultimate solve different problems. The radar uses a subset of each kit with authored effects and cast checks. The live game also has elevation, one-ways, teleports, destructible objects, fuel toggles, placement surfaces, ally effects, and more precise timing. These are not all modeled.

Sources: [Riot’s agent kits](https://playvalorant.com/en-us/agents/), [ability rules](https://wiki.playvalorant.com/en-us/Abilities).

## Map playbook

| Map | Useful decisions for a bot |
| --- | --- |
| Abyss | Clear bridge angles and route around gaps. On a B hit, separate Tower and Link. |
| Ascent | A Main hits can cut Tree and Heaven. On B, block Market and CT when entering from Main. Leave Market open if teammates are splitting through it. |
| Haven | Three sites make early rotations risky. On a C split, preserve Garage for teammates and screen the defender entrance. |
| Lotus | Contest Rubble with information and vision denial. A hits cut Top or Drop; C hits often cut Hall and Waterfall. Keep an option to rotate between the three sites. |
| Split | Mid control can open a second entrance. An A Main hit can cut Screens and Heaven; a B split needs a usable Heaven route. |
| Summit | A Art and B Tower are meaningful angles. The game’s movable walls can change rotations. The lab uses static radar geometry for this map. |
| Sunset | On a B Main hit, cut Market and Boba before the entry crosses. On an A Main/Elbow split, keep Elbow available and cut Alley and Link. |

Rushes commit with a compact group. Defaults take information across multiple lanes. Slow executes hold outside the choke before committing. Fakes show pressure at one site and hit another. Splits time two entrances together. Lurkers hold a different lane to catch a rotation. A retake uses the same principles in reverse: isolate post-plant sightlines, clear angles, then hold the defuse. The Lab schedules utility for each playbook phase, including opening pressure on the alternate site during a fake.

Sources: [Riot map layouts](https://playvalorant.com/en-us/maps/), [Sunset smoke guide](https://community.vnggames.com/news/val/valorant-huong-dan-chi-tiet-cach-d-ng-omen-smoke-tai-ban-do-sunset.html), [Lotus smoke setups](https://www.oneesports.gg/valorant/best-smokes-on-valorant-map-lotus/), [Summit setups](https://road2radiant.pro/en/guides/maps/summit).

## What the Valoscribe dataset represents

[Valoscribe](https://github.com/SphinxNumberNine/valoscribe) processes public professional broadcasts using OCR and HUD template matching. Its published Champions Paris 2025 corpus contains 71 map logs, of which 62 passed the author's validation. It includes event JSONL, frame CSVs, and metadata tying maps and teams to VLR and video URLs. The 2025 HUD configuration expects a specific overlay. The author's known issues include ignored preround casts, ambiguous Astra stars, Viper toggles, and timing artifacts on weapon ultimates and Neon sprint.

I downloaded three map event logs and their metadata from [Paper Rex vs. GIANTX](https://github.com/SphinxNumberNine/valoscribe/tree/main/champs2025_processed_vods/542197_paper_rex_vs_giantx), plus the Ascent frame CSV for inspection. The actual sampled logs have timers, teams, agent and ability names, and charge changes. The frame CSV shows HUD snapshots for ten players, including alive state, health, armor, and ability availability. It has no player position or aim fields. The ability events do not specify target coordinates. These are noisy observations from the broadcast, so use them for timing rather than as ground-truth tactical intent or smoke placement.

| VOD | Round starts | Dark Cover cast median, seconds into live round | Recon cast median, seconds into live round |
| --- | ---: | ---: | ---: |
| [Ascent](https://youtu.be/ly1woPj-9cc?t=67) | 24 | 19 | 16 (Recon Bolt) |
| [Lotus](https://youtu.be/YyGHiAWnJe0?t=61) | 23 | 12 | 8 (Haunt) |
| [Sunset](https://youtu.be/Fs2JVd6hsUo?t=48) | 19 | 16.5 | 9 (Recon Bolt) |

The table uses ability events with a live timer between 0 and 100 and computes elapsed time as 100 minus the displayed timer. For an opening prompt, the lab uses the median of the earliest quarter of each sample: smoke at roughly two seconds, recon at roughly two to three seconds. These numbers describe one series. They are starting points for eligible casts, not a rule for every round. The Sunset VOD-derived log shows a first-round opening smoke followed by attacker recon and defender recon. In the lab, early information utility and opening sightline cuts are separate from the later execute. Where to cast comes from the map playbook and terrain. Video frames were not downloaded or independently tracked for this version.

## Using the lab for local training

1. Choose a map, set attack and defense plans or vary them by round, then enter a seed. All ten slots use the selected map's trained policies. The same settings and model version reproduce the same match.
2. Open **Map result** and choose **Download simulation JSON**. The export identifies agent-utility mode and records the plans, buys, outcome, eliminations, and movement decisions. Casts include the agent, slot, time, origin, destination and purpose. Coordinates are percentages of the radar.
3. Open **Inspect recorded bot decisions** during playback to pause on a recorded tick and see what a bot chose and where it actually moved.
4. To retrain locally, use Node.js and Python with Pillow, then run `python tools/train_skirmish.py 3 4512 --map Haven` with the map you want. The trainer covers all sites and runs a separate tactic comparison. See the [training summary](tactical-lab-trained-weights.md).

The archived Valoscribe results above provide an external reference for cast timing. The current movement weights and utility preferences were trained on simulated rounds. To judge resemblance to professional play, compare against annotated rounds or [Riot/GRID official telemetry](https://riotesportsdata.com/en-us/valorant/).

The lab resolves round outcomes from its simulated fights and objectives. Its plant is checked at the end of the execute phase and requires a player to remain in range; its retake can end earlier on a completed defuse. Positioning, movement, barriers, and economy remain simplified. A useful next benchmark is one independently annotated Summit match, such as [100 Thieves vs. Nongshim RedForce](https://www.vlr.gg/754738), with movement and utility destinations reviewed round by round.
