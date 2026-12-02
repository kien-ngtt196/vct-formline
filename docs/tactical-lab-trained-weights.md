# Tactical Lab trained bot weights

Ten bots share one model design and one game engine. Each of the five Blue slots and five Red slots has a separate weight matrix in each map checkpoint. The Lab loads the matching checkpoint when you select a map.

## How the weights work

The JSON stores `models[team][slot][action][feature]`. Team 0 is Blue, team 1 is Red, and slot indices run from 0 to 4. Each model has a **3 × 9** matrix, for 27 weights per bot and 270 total.

| Row | Action | Effect |
| --- | --- | --- |
| 0 | Hold | Stops movement for the tick if its score is strictly highest. |
| 1 | Advance | Moves at the standard pace and wins score ties. |
| 2 | Hurry | Moves at 1.45 times standard pace if its score wins. |

Each action score is the weighted sum of `bias`, `attack`, `opening`, `execute`, `late`, `progress`, `tradePartner`, `contact`, and `routeRemaining`. A positive weight raises that action's score as the corresponding input increases. The existing engine still chooses routes, resolves fights, and handles the Spike.

## Training and evaluation

Each map ran three passes with equal coverage across its sites and both teams taking turns attacking. The objective awards one point for a win and adds small rewards for team and individual elimination differential. The trainer kept a weight change when it improved this objective on the sampled rounds.

| Map | Training rounds | Separate tactic rounds |
| --- | ---: | ---: |
| [Abyss](../src/web/static/assets/skirmish-weights-abyss.json) | 960 | 1,344 |
| [Ascent](../src/web/static/assets/skirmish-weights-ascent.json) | 960 | 1,344 |
| [Bind](../src/web/static/assets/skirmish-weights-bind.json) | 960 | 1,176 |
| [Breeze](../src/web/static/assets/skirmish-weights-breeze.json) | 960 | 1,176 |
| [Corrode](../src/web/static/assets/skirmish-weights-corrode.json) | 960 | 1,176 |
| [Fracture](../src/web/static/assets/skirmish-weights-fracture.json) | 960 | 1,176 |
| [Haven](../src/web/static/assets/skirmish-weights-haven.json) | 1,440 | 1,764 |
| [Icebox](../src/web/static/assets/skirmish-weights-icebox.json) | 960 | 1,176 |
| [Lotus](../src/web/static/assets/skirmish-weights-lotus.json) | 1,440 | 1,764 |
| [Pearl](../src/web/static/assets/skirmish-weights-pearl.json) | 960 | 1,176 |
| [Split](../src/web/static/assets/skirmish-weights-split.json) | 960 | 1,344 |
| [Summit](../src/web/static/assets/skirmish-weights-summit.json) | 960 | 1,344 |
| [Sunset](tactical-lab-sunset-benchmark.md) | 960 | 1,344 |

The contact input requires an enemy inside the bot's sight cone with a clear line and within range. Training runs with the same modeled cover, buy barriers, rotations, retakes, rifle saves, and directional aiming as live Lab matches. Open **Model training progress** to see the strongest tested tactics for each site.

To retrain, install Pillow and make Node.js available, then run `python tools/train_skirmish.py 3 4512 --map Haven` with the map you want. Use `--map all` to train all thirteen. The replay seed in the Lab controls individual matches.

[Scoring code](../src/web/static/assets/skirmish-policy.js) · [Trainer](../tools/train_skirmish.cjs)

## Ability training

Run `python tools/train_skirmish.py 1 76291 --map all --utility` to fit cast decisions while keeping the movement weights fixed. Each map tries three timing offsets on attack and defense, then compares playbook order, role preference and proximity among eligible casters. Tied win counts favor enemy blinds minus friendly blinds, plus enemies in the first Recon Bolt or Haunt scan, plus blocked movement ticks divided by 48. Exactly tied scores keep the earlier candidate. These weights are experimental. A blocked tick counts one opponent whose movement was stopped by denial or a barrier without another contest. Scan counts measure line-of-sight exposure at arrival. The search scores team round wins. Each candidate faces the same seeded drafts and site scenarios. Final evaluation uses fresh seeds, with both teams using their fitted settings, and repeats those rounds with default settings for both teams.

The trials represent normal-credit round-six scenarios. They exercise purchased utility. They do not measure ultimate use or low-credit decision quality. The full-match regression also exercises buy, carryover and replay behavior. The [agent reference](tactical-lab-abilities.md) lists the currently scheduled abilities.
