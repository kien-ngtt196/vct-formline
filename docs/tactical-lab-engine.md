# Tactical Lab: simulation engine

The Lab uses a shared 2D engine, a selected radar, two fixed teams of trained bots, a replay seed, and optional attack and defense plans. It produces a round timeline, radar tracks, and a match result. Each map has ten policy matrices that determine movement pacing.

## From setup to replay

1. Build two fixed teams of five numbered bots and initialize the seeded random generator.
2. Create a terrain grid from the radar's alpha channel and subtract solid cover traced inside the map's silhouette. Movement, shots, and the sight overlay use this terrain, with 8-way A\* and line-of-sight path smoothing avoiding diagonal corner-cutting. The red attacker and teal defender lines are registered from the supplied in-game buy-phase screenshots. Bots route within their spawn area with the gates closed. Where a traced gate leaves a gap in the grid, the engine widens the collision slightly or limits movement by distance to the nearest gate. The live round uses the full terrain.
3. For each round, pick a tactical plan and build each bot's buy-phase loadout from credits and weapons carried by survivors. Assign role-spaced routes for opening, execute, and late-round phases.
4. Advance movement and resolve action in 48 ticks per phase. Test routes and sightlines against terrain. The Lab buys and schedules utility from the drafted agents, gating casts on enemy presence, shared team intel, and directional ally flash safety, while applying concuss movement/combat penalties and molly flush effects. See the [ability and role reference](tactical-lab-abilities.md).
5. Resolve engagements only when the target is in the shooter's 60° radar sight cone and within clear range. Moving bots slice corners toward clear danger anchors, react to gunfire/audio/scan team intel, and stationary bots hold clear tactical sightlines instead of staring into walls. Matchups that pass the sight check are ranked using distance, weapon range curves, armor, movement accuracy, crossfires, trade/refrag windows, stun/molly/scan debuffs, bot skill, and seeded reaction variation, while awarding crossfire and utility assists. Players actively defusing cannot shoot, and solo defenders clear close threats before sticking a 7s defuse unless time forces the stick.
6. Resolve the objective. Attacker elimination ends the round before the plant. After planting, the surviving defenders must defuse. When the last defender dies, a defuse completes, the planted Spike detonates, or the unplanted round timer expires, the engine records the winner from that outcome. The radar jumps to the result once it reaches the decisive event.
7. Settle credits per player, carry surviving weapons forward, and repeat. The first 12 rounds precede the side swap. The map ends at 13 wins with a lead of two, with a 30–30 draw cap in the Lab.

## What the engine owns

| Subsystem | Responsibility |
| --- | --- |
| [Map and phase data](../src/web/static/simulator-tactics.js) | Map routes, spawns, buy barriers, plant positions, and phase timing. |
| [Movement and perception](../src/web/static/assets/simulator-movement.js) | Terrain navigation, position and aim updates, visibility checks, effects on movement, and samples for radar playback. |
| [Utility and round rules](../src/web/static/assets/simulator-utility.js) | Loadouts, utility eligibility, cast scheduling, firefights, plant/defuse checks, and credit settlement. |
| [Smoke placements](../src/web/static/assets/simulator-smokes.js) and [ability geometry](../src/web/static/assets/simulator-ability-geometry.js) | Site and lane targets, effect footprints, duration, and radar data. |
| [Map orchestration](../src/web/static/assets/simulator-skirmish.js) | Fixed bot lineups, strategy controls, seed, round loop, score, and JSON export. |
| [Radar](../src/web/static/simulator-radar.js) and [commentary](../src/web/static/assets/simulator-commentary.js) | Playback of recorded events. Playback speed and skipping do not change match outcomes. |

The **replay seed** controls random decisions such as the tactical plan and duel reaction variation. Reproduction requires the same map, attack and defense settings, engine version, and model checkpoint.

In the Lab radar, open **Inspect recorded bot decisions** to pause, pick a bot, and scrub the recorded ticks in the selected phase. The radar uses the same terrain grid and stored positions used by the simulation. The inspector shows the bot's chosen pace separately from the movement that actually happened, such as a route being contested. The downloadable JSON includes the same decision samples. Standard playback smooths the recorded movement for display.

## Where the simulation is approximate

The Lab models a radar view. It uses simplified weapons and shields, static map geometry, and authored choke targets. Fracture's Split and Lurk plans can stage bots from its Attacker Side Bridge. Bind's teleporters, Fracture's zipline travel, and vertical movement remain outside the 2D combat model. Planting is checked near the end of the execute phase and requires a player in range over the last four seconds. Full defuse is modeled as a seven-second action. Its results are synthetic matches.

Read the [tactical playbook](tactical-lab-rule-based-bots.md) for tactics and the [trained weights summary](tactical-lab-trained-weights.md) for the learned decisions.
