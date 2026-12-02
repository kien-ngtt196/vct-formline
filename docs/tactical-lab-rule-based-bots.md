# Tactical Lab tactical playbook

The ten trained bots use a programmed playbook for plans and routes. Drafted roles determine the entry, support, and flank assignments. The playbook proposes cast opportunities. The map checkpoint adjusts timing and caster preference among eligible teammates.

## Choosing a plan

At the beginning of each round the simulator uses the replay seed to pick a target site, an alternate site, and an attacking plan. Choose a fixed plan in Match setup or let the Lab sample it each round. The target site still varies across the full map. The defending plan is chosen from **Hold**, **Delay**, **Take space**, **Fight mid**, and **Flank**.

| Attack plan | What the programmed routes do |
| --- | --- |
| Default | Most players approach the target. The support player checks mid and the lurker takes an alternate lane. |
| Slow execute | The group advances partway during the opening, then commits through a mapped entrance. |
| Rush | The group goes toward Main on a shorter opening schedule. |
| Split | A pair takes a connector while the rest approach through Main. |
| Mid to | The pack takes mid and turns toward the site through the connector. |
| Lurk | A player takes the alternate lane and joins the play late. |

Each side uses role-differentiated route assignments (`lead` Duelist, `support` Initiator, `lurk` Sentinel/flex) so teammates stagger and crossfire instead of clumping on one cell. Attackers transfer the spike to the closest main-pack survivor if the planter falls during the execute, and hold post-plant sightlines on the spike (collapsing on defuse taps). Defenders hold off-site anchors until real team confirmation (eliminations, multi-player scans/sightings, or execute utility) before rotating, and stage before flooding retakes.

## Movement decisions

Each phase supplies waypoints through map callouts. Bots push past brief choke contests when executing, trading a fallen teammate, or swinging behind friendly utility. After a plant, a defender trying to defuse stops moving and shooting while the defuse runs, or clears close watching attackers first when time permits. The [engine](tactical-lab-engine.md) handles loadouts, team intel, directional flashes, and round outcomes.

Each bot uses its [trained weights](tactical-lab-trained-weights.md) to hold, advance, or hurry. See the [Sunset tactic benchmark](tactical-lab-sunset-benchmark.md) for results across opposing plans.

Implementation: [map routes](../src/web/static/simulator-tactics.js), [movement and visibility](../src/web/static/assets/simulator-movement.js), [single-map planner](../src/web/static/assets/simulator-skirmish.js).
