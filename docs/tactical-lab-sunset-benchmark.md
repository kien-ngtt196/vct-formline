# Sunset gunplay benchmark

The checkpoint `sunset-gunplay-cf557de87554` was trained with the Lab's rotation, retake, rifle-save, and directional aiming rules. Each comparison paired an attack plan and a defense plan in full-buy rounds, alternating Blue and Red as attackers. Bots enter each test with 5,000 credits. Shots require a clear line within the shooter's 60° radar cone.

## Attack

| Plan | Site A wins | Site B wins |
| --- | ---: | ---: |
| Rush | 39/84 (46.4%) | 42/84 (50.0%) |
| Default | 37/84 (44.0%) | 43/84 (51.2%) |
| Slow execute | 34/84 (40.5%) | 46/84 (54.8%) |
| Split | 43/84 (51.2%) | **65/84 (77.4%)** |
| Lurk | 32/84 (38.1%) | **65/84 (77.4%)** |
| Fake | 13/84 (15.5%) | 44/84 (52.4%) |
| Group late | 38/84 (45.2%) | 44/84 (52.4%) |
| Mid to | **52/84 (61.9%)** | 61/84 (72.6%) |

## Defense

| Plan | Site A wins | Site B wins |
| --- | ---: | ---: |
| Hold | 32/96 (33.3%) | 28/96 (29.2%) |
| Delay | 32/96 (33.3%) | 28/96 (29.2%) |
| Take space | 81/96 (84.4%) | 53/96 (55.2%) |
| Fight mid | **94/96 (97.9%)** | **54/96 (56.2%)** |
| Flank | 44/96 (45.8%) | 16/96 (16.7%) |
| Crossfire | 38/96 (39.6%) | 45/96 (46.9%) |
| Site stack | 63/96 (65.6%) | 38/96 (39.6%) |

Training tunes movement pace. The engine supplies routes, objective priorities, rifle-save decisions, and aiming. These results describe simulated full-buy rounds. The [checkpoint](../src/web/static/assets/skirmish-weights.json) contains the raw counts.
