# 5v5 Lab ability reference

The descriptions below come from the published agent inventory. Prices, charges and ranges in the Lab column are simulator parameters. The game-data feed does not publish shop prices.

[Agent inventory and game descriptions](https://valorant-api.com/v1/agents?isPlayableCharacter=true)

## Team assignments

| Role | Attack | Defense |
| --- | --- | --- |
| Duelist | Leads the entry group and gets first choice of mobility at the choke. | Contests the opening on aggressive plans, or joins a retake. |
| Initiator | Checks the approach and sets up the entry with a flash or recon. | Checks for pressure and helps clear the site on a retake. |
| Controller | Covers the selected site entrances. Defaults and fakes can reserve a charge for the real hit. | Screens the entry or isolates a lane for teammates retaking. |
| Sentinel | Sets flank utility and takes the lurk assignment when the plan calls for it. | Sets up before barriers drop. Eligible devices activate near approaching attackers. |

Slots substitute when the draft lacks a role. A cast requires a living eligible caster, a charge or sufficient ultimate points, and a reachable destination under the modeled range. Controlled drones hold their caster in place. Each map learns a separate cast timing for attack and defense. The playbook supplies the target and ability category.

## Reading the numbers

Casts use the same timeline as combat and playback. The simulation simplifies fuel, stars, ultimate points and damage. “Reference only” means the bot has no cast behavior for that ability. A shared range limit is a simulation cap.

## Gekko · Initiator

| Ability | Game usage | Lab behavior and budget |
| --- | --- | --- |
| Wingman | EQUIP a destructible Wingman. FIRE to send it forward. Chases the first enemy it sees, concussing on impact. ALT FIRE to have Wingman plant or defuse at a targeted bomb site. Reverts to a Globule. | clear · 300 credits · 1 charge(s) · 32 m cast cap |
| Dizzy | EQUIP a destructible Dizzy. FIRE to throw. Fires plasma at enemies in line of sight, blinding them. Reverts to a Globule. | flash · 0 credits · 1 charge(s) · first charge free · 32 m cast cap |
| Mosh Pit | EQUIP Mosh. FIRE to throw. ALT FIRE to lob. On landing, create a zone that deals low damage over time before exploding, dealing high damage to all players. Reverts to a Globule. | denial · 250 credits · 1 charge(s) · 32 m cast cap |
| Thrash | EQUIP a destructible Thrash. FIRE to take control. FIRE again to lunge and explode, detaining all players. FIRE while lunging to explode early. Reverts to a Globule only once. | Reference only |

## Fade · Initiator

| Ability | Game usage | Lab behavior and budget |
| --- | --- | --- |
| Seize | EQUIP Seize. FIRE to throw. REACTIVATE to drop early. On landing, deafen, decay, and tether enemies. | disrupt · 200 credits · 1 charge(s) · 32 m cast cap |
| Haunt | EQUIP a destructible Haunt. FIRE to throw. REACTIVATE to drop early. On landing, mark and reveal enemies in range and line of sight. | recon · 0 credits · 1 charge(s) · first charge free · 36 m cast cap · 50 s refill |
| Prowler | EQUIP a destructible Prowler. FIRE to send it forward. HOLD FIRE to steer towards your crosshair. Chases the first enemy or Terror Trail it sees, nearsighting on impact. | clear · 250 credits · 1 charge(s) · 32 m cast cap |
| Nightfall | EQUIP Nightfall. FIRE to send forward a wave that deafens, decays, and marks enemies. | Ultimate · 7 Lab points · 85 m cast cap |

## Breach · Initiator

| Ability | Game usage | Lab behavior and budget |
| --- | --- | --- |
| Flashpoint | EQUIP a Flashpoint. FIRE to send it through a wall, exploding to flash all players looking at it. | flash · 250 credits · 1 charge(s) · 32 m cast cap |
| Fault Line | EQUIP Fault Line. HOLD FIRE to increase distance. RELEASE to detonate a zone that concusses all players. | disrupt · 0 credits · 1 charge(s) · first charge free · 64 m cast cap |
| Aftershock | EQUIP Aftershock. FIRE to send a zone through a wall, exploding to repeatedly deal damage to all players. | denial · 200 credits · 1 charge(s) · 32 m cast cap |
| Rolling Thunder | EQUIP Rolling Thunder. FIRE to send forward a wave that concusses and knocks up all players. | Ultimate · 7 Lab points · 40 m cast cap |

## Deadlock · Sentinel

| Ability | Game usage | Lab behavior and budget |
| --- | --- | --- |
| Sonic Sensor | EQUIP a destructible Sonic Sensor. FIRE to place. Triggers on nearby detected enemy noise, creating a zone that concusses all players. Sonic Sensor stealths after placement. Can be picked up. | trap · 200 credits · 1 charge(s) · 32 m cast cap |
| Barrier Mesh | EQUIP Barrier Mesh. FIRE to throw. On landing, create destructible markers that fortify after a delay. These markers form barriers that block player movement. | barrier · 400 credits · 1 charge(s) · 32 m cast cap |
| GravNet | EQUIP GravNet. FIRE to throw. ALT FIRE to lob. Explodes on landing, forcing all players to crouch and move slowly until they remove the net. | disrupt · 0 credits · 1 charge(s) · first charge free · 32 m cast cap |
| Annihilation | EQUIP Annihilation. FIRE to launch a zone, forcing the first enemy caught into a destructible cocoon that pulls them along a path for lethal damage unless the cocoon is destroyed. | Reference only |

## Tejo · Initiator

| Ability | Game usage | Lab behavior and budget |
| --- | --- | --- |
| Guided Salvo | EQUIP a tactical map. FIRE to set locations. ALT FIRE to launch missiles that travel to and repeatedly pulse, dealing damage to all players. | denial · 150 credits · 1 charge(s) · 45 m cast cap |
| Special Delivery | EQUIP Special Delivery. FIRE to launch. ALT FIRE to launch with a bounce. Explodes on any surface, concussing and damaging all players. | disrupt · 200 credits · 1 charge(s) · 32 m cast cap |
| Armageddon | EQUIP a tactical map. FIRE to set, pivot and FIRE again to cast a wave that deals high damage to all players. ALT FIRE to cancel targeting. | Ultimate · 7 Lab points · 85 m cast cap |
| Stealth Drone | EQUIP a destructible Stealth Drone. FIRE to take control. FIRE again to reveal and suppress nearby enemies in range and line of sight. | recon · 400 credits · 1 charge(s) · 22 m cast cap · 6 s channel |

## Raze · Duelist

| Ability | Game usage | Lab behavior and budget |
| --- | --- | --- |
| Blast Pack | INSTANTLY throw a destructible Blast Pack that sticks to surfaces that fully arms after a delay. REACTIVATE to detonate, knocking away anything hit. If fully armed, Blast Pack will also deal damage to enemies. | entry · 200 credits · 2 charge(s) · 25 m cast cap |
| Paint Shells | EQUIP Paint Shells. FIRE to throw. ALT FIRE to lob. After a delay, explode, dealing damage and creating sub-munitions, each also dealing damage to all players. Resets every two kills. | denial · 0 credits · 1 charge(s) · first charge free · 32 m cast cap |
| Boom Bot | EQUIP a destructible Boom Bot. FIRE to send it forward. Chases the first enemy it sees, exploding and dealing damage to enemies on impact. | clear · 300 credits · 1 charge(s) · 24 m cast cap |
| Showstopper | INSTANTLY prepare Showstopper. FIRE to launch. Explodes on any surface, dealing high damage to all players. | Ultimate · 7 Lab points · 85 m cast cap |

## Chamber · Sentinel

| Ability | Game usage | Lab behavior and budget |
| --- | --- | --- |
| Rendezvous | EQUIP a destructible Rendezvous. FIRE to place. While in range, REACTIVATE to instantly teleport to it. Can be recalled. | Reference only |
| Trademark | EQUIP a destructible Trademark. FIRE to place. Triggers on nearby visible enemies in range, creating a zone that slows all players. Can be recalled. | trap · 200 credits · 1 charge(s) · 32 m cast cap |
| Headhunter | EQUIP Headhunter. FIRE to shoot. ALT FIRE to aim down sights. | Reference only |
| Tour De Force | ACTIVATE to access a sniper rifle that deals lethal damage with direct hits to the upper body. FIRE to shoot. ALT FIRE to aim down sights. On kills, create a zone that slows all players. | Reference only |

## KAY/O · Initiator

| Ability | Game usage | Lab behavior and budget |
| --- | --- | --- |
| FRAG/ment | EQUIP FRAG/ment. FIRE to throw. ALT FIRE to lob. Explodes on landing, repeatedly dealing pulses of damage to all players. | denial · 200 credits · 1 charge(s) · 32 m cast cap |
| FLASH/drive | EQUIP a FLASH/drive. FIRE to throw. ALT FIRE to lob. After a delay, explode, flashing all players looking at it. | flash · 250 credits · 2 charge(s) · 32 m cast cap |
| ZERO/point | EQUIP a destructible ZERO/point. FIRE to throw. Pulses on any surface, suppressing enemies within range. | recon · 0 credits · 1 charge(s) · first charge free · 50 m cast cap |
| NULL/cmd | INSTANTLY gain overloaded and repeatedly send out a pulse that suppresses enemies within range. Overloaded grants combat stim. Upon taking lethal damage, KAY/O is downed and can be re-stabilized. | Ultimate · 7 Lab points · 85 m cast cap |

## Skye · Initiator

| Ability | Game usage | Lab behavior and budget |
| --- | --- | --- |
| Trailblazer | EQUIP a destructible Trailblazer. FIRE to take control. FIRE again to lunge and explode, concussing all players and dealing damage to enemies on direct hits. | clear · 300 credits · 1 charge(s) · 24 m cast cap · 6 s channel |
| Guiding Light | EQUIP a Guiding Light. FIRE to send it forward. HOLD FIRE to steer towards your crosshair. REACTIVATE to detonate, flashing all players looking at it. | flash · 250 credits · 2 charge(s) · first charge free · 45 m cast cap |
| Regrowth | EQUIP Regrowth. HOLD FIRE to heal allies in range and line of sight. Uses a limited healing pool. Cannot heal self. | Reference only |
| Seekers | EQUIP destructible Seekers. FIRE to send out up to three Seekers. Chases the three closest enemies, nearsighting and slowing on impact. | Ultimate · 7 Lab points · 85 m cast cap |

## Cypher · Sentinel

| Ability | Game usage | Lab behavior and budget |
| --- | --- | --- |
| Cyber Cage | INSTANTLY throw a Cyber Cage. INTERACT to create a vision-blocking cylinder that plays an audio cue when enemies come in contact. Can be picked up during BUY PHASE. | smoke · 100 credits · 2 charge(s) · 18 m cast cap |
| Spycam | EQUIP a destructible Spycam. FIRE to place. Spycam stealths after placement. REACTIVATE to control it. FIRE to shoot a dart that snapshots enemies hit until they remove it. Can be picked up. | recon · 0 credits · 1 charge(s) · first charge free · 20 m cast cap |
| Trapwire | EQUIP a destructible Trapwire. FIRE to place a wire between surfaces. Trapwire stealths after placement. Triggers when enemies come in contact, tethering enemies, and after a delay, revealing them if Trapwire is not destroyed. Can be picked up. | trap · 200 credits · 2 charge(s) · 14 m cast cap |
| Neural Theft | ACTIVATE on a targeted dead enemy. After a delay, snapshot living enemies twice. | Reference only |

## Sova · Initiator

| Ability | Game usage | Lab behavior and budget |
| --- | --- | --- |
| Shock Bolt | EQUIP a Shock Bolt. FIRE to shoot a bolt that explodes on any surface, dealing damage to all players. HOLD FIRE to increase the bolt’s velocity. ALT FIRE to add up to two bounces. | denial · 150 credits · 2 charge(s) · 32 m cast cap |
| Recon Bolt | EQUIP a destructible Recon Bolt. FIRE to shoot a bolt that repeatedly reveals nearby enemies in range and line of sight. HOLD FIRE to increase the bolt’s velocity. ALT FIRE to add up to two bounces. | recon · 0 credits · 1 charge(s) · first charge free · 100 m cast cap · 50 s refill |
| Owl Drone | EQUIP a destructible Owl Drone. FIRE to take control. FIRE again to shoot a dart that repeatedly reveals enemies. | recon · 400 credits · 1 charge(s) · 23 m cast cap · 7 s channel |
| Hunter's Fury | EQUIP Hunter’s Fury. FIRE to shoot a zone that deals damage. Can be fired up to two more times. Enemies hit are revealed to Sova. | Reference only |

## Miks · Controller

| Ability | Game usage | Lab behavior and budget |
| --- | --- | --- |
| M-pulse | EQUIP a destructible M-Pulse. ALT FIRE to toggle between concuss or heal. FIRE to throw. Repeatedly pulses on landing, applying the selected effect on all players within range. | denial · 250 credits · 1 charge(s) · 32 m cast cap |
| Waveform | EQUIP a tactical map. FIRE to set smoke locations. ALT FIRE to cast smokes. | smoke · 100 credits · 2 charge(s) · first charge free · 55.5 m cast cap |
| Harmonize | EQUIP Harmonize. FIRE on a targeted ally to grant combat stim and haste to them and yourself. On kills while active, refresh the buff if both Harmonized players are still alive. ALT FIRE to self-cast with no refresh. | support · 200 credits · 1 charge(s) · 32 m cast cap |
| Bassquake | EQUIP Bassquake. FIRE to send forward a zone that deafens, knocks back, and slows all players. | Ultimate · 7 Lab points · 85 m cast cap |

## Killjoy · Sentinel

| Ability | Game usage | Lab behavior and budget |
| --- | --- | --- |
| Nanoswarm | EQUIP a destructible Nanoswarm. FIRE to throw. ALT FIRE to lob. Nanoswarm stealths after landing. INTERACT to create a zone that deals damage to all players. Can be picked up during BUY PHASE. | denial · 200 credits · 2 charge(s) · 25 m cast cap |
| ALARMBOT | EQUIP a destructible Alarmbot. FIRE to place. Alarmbot stealths after placement. Triggers on nearby visible enemies in range. Chases the first enemy it sees, exploding and applying vulnerable. Can be recalled. | trap · 200 credits · 1 charge(s) · 12 m cast cap |
| TURRET | EQUIP a destructible Turret. While equipped, REACTIVATE to flip the direction or HOLD ALT FIRE to rotate. FIRE to place. Shoots at enemies in line of sight. Can be recalled. | trap · 0 credits · 1 charge(s) · first charge free · 14 m cast cap |
| Lockdown | EQUIP a destructible Lockdown. FIRE to prepare a zone. After a delay, detain enemies within range. | Ultimate · 7 Lab points · 85 m cast cap |

## Harbor · Controller

| Ability | Game usage | Lab behavior and budget |
| --- | --- | --- |
| High Tide | EQUIP High Tide. FIRE to send forward a vision-blocking wall that slows all players who come in contact. HOLD FIRE to steer towards your crosshair. ALT FIRE to stop early. | wall · 300 credits · 1 charge(s) · 85 m cast cap |
| Storm Surge | EQUIP Storm Surge. FIRE to throw. Explodes on landing, nearsighting and slowing all players. | disrupt · 200 credits · 1 charge(s) · 32 m cast cap |
| Cove | ENTER The Deep. REACTIVATE to cast a smoke. HOLD FIRE/ALT FIRE to adjust distance. RELOAD to toggle view. After casting, REACTIVATE to transform the smoke into a destructible shield. | smoke · 0 credits · 1 charge(s) · first charge free · 35 m cast cap |
| Reckoning | EQUIP Reckoning. FIRE to push forward a vision-blocking wall that nearsights and slows all players who come in contact. REACTIVATE to stop the wall early. | Ultimate · 7 Lab points · 85 m cast cap |

## Vyse · Sentinel

| Ability | Game usage | Lab behavior and budget |
| --- | --- | --- |
| Shear | EQUIP Shear. FIRE to place. Shear stealths after placement. Triggers when enemies walk on it, and after a delay, create a brief indestructible wall. Can be recalled during BUY PHASE. | trap · 200 credits · 1 charge(s) · 32 m cast cap |
| Arc Rose | EQUIP a destructible Arc Rose. FIRE to place. ALT FIRE to place it through a wall. REACTIVATE to flash all players looking at it. Can be recalled. | flash · 0 credits · 1 charge(s) · first charge free · 32 m cast cap |
| Razorvine | EQUIP a destructible Razorvine. FIRE to throw. Razorvine stealths after landing. INTERACT to create a zone that slows and deals damage when players move through it. Can be recalled during BUY PHASE. | denial · 150 credits · 1 charge(s) · 32 m cast cap |
| Steel Garden | EQUIP Steel Garden. FIRE to prepare a zone. After a delay, jam enemy primary weapons within range. | Ultimate · 7 Lab points · 85 m cast cap |

## Viper · Controller

| Ability | Game usage | Lab behavior and budget |
| --- | --- | --- |
| Poison Cloud | EQUIP Poison Cloud. FIRE to throw. ALT FIRE to lob. REACTIVATE to consume fuel to create a toxic smoke that decays enemies. Can be picked up during BUY PHASE. | smoke · 200 credits · 1 charge(s) · 35 m cast cap |
| Toxic Screen | EQUIP Toxic Screen. FIRE to send forward and place a line of emitters. REACTIVATE to consume fuel to create a toxic vision-blocking wall that decays enemies. | wall · 0 credits · 1 charge(s) · first charge free · 85 m cast cap |
| Snake Bite | EQUIP Snake Bite. FIRE to launch. On landing, create a zone that grants vulnerable and deals low damage to all players. | denial · 300 credits · 1 charge(s) · 32 m cast cap |
| Viper's Pit | EQUIP Viper’s Pit. FIRE to form a large toxic vision-blocking cloud that decays enemies inside. HOLD ACTIVATE to cancel the cloud. | Ultimate · 7 Lab points · 85 m cast cap |

## Hush · Duelist

| Ability | Game usage | Lab behavior and budget |
| --- | --- | --- |
| Flashbulb | EQUIP Flashbulb. FIRE to throw. ALT FIRE to prepare it instead. REACTIVATE to direct it towards your crosshair. Explodes on any surface or after a delay, flashing all players looking at it. | flash · 200 credits · 1 charge(s) · 32 m cast cap |
| Displacement | EQUIP Displacement. FIRE to throw. ALT FIRE to prepare it instead. REACTIVATE to direct it towards your crosshair. Explodes on any surface or after a delay, pulling all players towards the center and concussing them if they collide with any surface or another player. Resets every two kills. | disrupt · 0 credits · 1 charge(s) · first charge free · 32 m cast cap |
| Flow | INSTANTLY create an anchor. If Hush is in the air, briefly levitate in place. After a delay, propel towards it. | entry · 200 credits · 1 charge(s) · 25 m cast cap |
| Suspension | INSTANTLY prepare Suspension. FIRE to send it forward, steering with your crosshair. REACTIVATE or press FIRE again to detonate, levitating all players. | Ultimate · 7 Lab points · 85 m cast cap |
| Telekinesis | Hush can pick up weapons, the Spike, and INTERACT with switches from an increased range. | Reference only |

## Phoenix · Duelist

| Ability | Game usage | Lab behavior and budget |
| --- | --- | --- |
| Blaze | EQUIP Blaze. FIRE to send forward a vision-blocking fire wall that deals damage to all players. HOLD FIRE to steer towards your crosshair. | wall · 150 credits · 1 charge(s) · 85 m cast cap |
| Hot Hands | EQUIP Hot Hands. FIRE to throw. ALT FIRE to lob. On landing, create a fire zone that deals damage to all players. | denial · 200 credits · 1 charge(s) · 32 m cast cap |
| Curveball | EQUIP a Curveball. FIRE to curve left, ALT FIRE to curve right. After a delay, explode, flashing all players looking at it. Resets every two kills. | flash · 250 credits · 1 charge(s) · first charge free · 32 m cast cap |
| Run it Back | INSTANTLY place a marker at your location. Upon taking lethal damage or when Run it Back expires, return to the marker with full health and the amount of armor you had when the ability was activated. | Ultimate · 7 Lab points · 85 m cast cap |

## Veto · Sentinel

| Ability | Game usage | Lab behavior and budget |
| --- | --- | --- |
| Interceptor | EQUIP a destructible Interceptor. FIRE to place. REACTIVATE to activate. While active, destroy any enemy utility that can be shot or would bounce off players in range and line of sight. Can be recalled. | trap · 0 credits · 1 charge(s) · first charge free · 32 m cast cap |
| Crosscut | EQUIP a destructible Crosscut. FIRE to place. While in range, INTERACT to teleport to it. Can be recalled during BUY PHASE. | Reference only |
| Evolution | INSTANTLY gain evolution. Evolution grants combat stim, continuous healing, and immunity to all debuffs and damage, except weapons. | Reference only |
| Chokehold | EQUIP a destructible Chokehold. FIRE to throw. Chokehold stealths after landing. Triggers on nearby visible enemies in range, deafening, decaying, and tethering enemies. Can be recalled during BUY PHASE. | disrupt · 200 credits · 1 charge(s) · 32 m cast cap |

## Astra · Controller

| Ability | Game usage | Lab behavior and budget |
| --- | --- | --- |
| Nova Pulse | ACTIVATE a Star to detonate it, concussing all players hit. | disrupt · 200 credits · 1 charge(s) · 32 m cast cap |
| Nebula | ACTIVATE a Star to transform it into a smoke. | smoke · 150 credits · 2 charge(s) · first charge free · 100 m cast cap |
| Gravity Well | ACTIVATE a Star to create a zone that pulls all players to the center, exploding and applying vulnerable to all players. | disrupt · 200 credits · 1 charge(s) · 32 m cast cap |
| Cosmic Divide | ENTER Astral Form. ALT FIRE to EQUIP Cosmic Divide. FIRE to set, pivot and FIRE again to create an indestructible wall that blocks audio. | Ultimate · 7 Lab points · 85 m cast cap |
| Astral Form | ACTIVATE ULTIMATE to ENTER Astral Form. FIRE to cast Stars. INTERACT to recall a Star. Recalling a Star forms a brief smoke. | Reference only |

## Brimstone · Controller

| Ability | Game usage | Lab behavior and budget |
| --- | --- | --- |
| Stim Beacon | INSTANTLY throw a Stim Beacon. On landing, create a zone that grants combat stim and haste to allies. | support · 200 credits · 1 charge(s) · 32 m cast cap |
| Incendiary | EQUIP Incendiary. FIRE to launch. On landing, create a zone that deals damage to all players. | denial · 250 credits · 1 charge(s) · 32 m cast cap |
| Sky Smoke | EQUIP a tactical map. FIRE to set smoke locations. ALT FIRE to cast smokes. | smoke · 100 credits · 3 charge(s) · first charge free · 55 m cast cap |
| Orbital Strike | EQUIP a tactical map. FIRE to cast an Orbital Strike at a location, dealing high damage over time to all players. | Reference only |

## Iso · Duelist

| Ability | Game usage | Lab behavior and budget |
| --- | --- | --- |
| Undercut | EQUIP Undercut. FIRE to send it forward. Applies suppress and vulnerable to all players. | disrupt · 200 credits · 1 charge(s) · 32 m cast cap |
| Kill Contract | EQUIP Kill Contract. FIRE to send forward a zone that pulls you and the first enemy hit into a duel. Channel Focus at the start of a duel. | Reference only |
| Double Tap | INSTANTLY channel Focus. Gain a shield that blocks one instance of damage. | Reference only |
| Contingency | EQUIP Contingency. FIRE to push forward an indestructible vision-blocking wall. ALT FIRE for a slower wall. | wall · 200 credits · 1 charge(s) · 85 m cast cap |

## Clove · Controller

| Ability | Game usage | Lab behavior and budget |
| --- | --- | --- |
| Pick-me-up | ACTIVATE on a targeted dead enemy that you damaged or killed to gain haste and overheal. | Reference only |
| Ruse | EQUIP a tactical map. FIRE to set smoke locations. ALT FIRE to cast smokes. While dead, Clove can access Ruse to cast brief smokes. | smoke · 150 credits · 2 charge(s) · first charge free · 55 m cast cap |
| Not Dead Yet | On death, ACTIVATE to channel a self-resurrect. During the channel, Clove is intangible. REACTIVATE to end the channel early. Once resurrected, secure a kill or damaging assist to stay alive. | Reference only |
| Meddle | EQUIP Meddle. FIRE to throw. Explodes on landing, decaying all players. | disrupt · 250 credits · 1 charge(s) · 32 m cast cap |

## Neon · Duelist

| Ability | Game usage | Lab behavior and budget |
| --- | --- | --- |
| High Gear | INSTANTLY consume fuel to gain haste. REACTIVATE to cancel. ALT FIRE to slide forward or in your movement direction. Slide resets every two kills. | entry · 0 credits · 1 charge(s) · first charge free · 25 m cast cap |
| Relay Bolt | INSTANTLY throw a bolt that bounces once. Explodes on each surface, concussing all players. | disrupt · 200 credits · 1 charge(s) · 32 m cast cap |
| Fast Lane | INSTANTLY launch two vision-blocking walls that extend until they hit a surface. | wall · 300 credits · 1 charge(s) · 85 m cast cap |
| Overdrive | INSTANTLY refresh High Gear. Access an accurate lightning beam that can be used while activating High Gear. FIRE to shoot. On kills, fully recharge fuel. | Ultimate · 7 Lab points · 85 m cast cap |

## Yoru · Duelist

| Ability | Game usage | Lab behavior and budget |
| --- | --- | --- |
| FAKEOUT | EQUIP Fakeout. FIRE to send a destructible clone forward. ALT FIRE to place a marker at your location. INTERACT to transform the marker into a clone. Clones continuously walk forward and will turn toward the first enemy that shoots it, flashing all players looking at it. | clear · 100 credits · 1 charge(s) · 32 m cast cap |
| BLINDSIDE | EQUIP Blindside. FIRE to throw. After bouncing off a surface, explode, flashing all players looking at it. | flash · 250 credits · 1 charge(s) · 32 m cast cap |
| GATECRASH | EQUIP a Gatecrash. FIRE to send it forward. ALT FIRE to place. REACTIVATE to teleport to it. INTERACT to fake a teleport. Resets every two kills. | entry · 150 credits · 1 charge(s) · 25 m cast cap |
| DIMENSIONAL DRIFT | EQUIP Dimensional Drift. FIRE to become intangible and invisible. Gatecrash is accessible during this state. REACTIVATE to exit early. | Ultimate · 7 Lab points · 85 m cast cap |

## Waylay · Duelist

| Ability | Game usage | Lab behavior and budget |
| --- | --- | --- |
| Refract | INSTANTLY place a marker at your location. REACTIVATE to travel to it. While traveling, Waylay is immune but cannot see enemies. Resets every two kills. | Reference only |
| Saturate | EQUIP Saturate. FIRE to throw. Explodes on landing, hindering all players. | disrupt · 200 credits · 1 charge(s) · 32 m cast cap |
| Lightspeed | EQUIP Lightspeed. FIRE to dash forward twice. ALT FIRE to dash forward once. Only the first dash can launch upward. | entry · 200 credits · 1 charge(s) · 25 m cast cap |
| Convergent Paths | EQUIP Convergent Paths. FIRE to gain haste and send forward a zone that hinders all players. | Ultimate · 7 Lab points · 85 m cast cap |

## Sage · Sentinel

| Ability | Game usage | Lab behavior and budget |
| --- | --- | --- |
| Slow Orb | EQUIP a Slow Orb. FIRE to throw. On landing, create a zone that slows all players and plays an audio cue when enemies run through it. | denial · 200 credits · 1 charge(s) · 32 m cast cap |
| Healing Orb | EQUIP Healing Orb. FIRE on a damaged ally to grant healing. ALT FIRE to self-cast. | Reference only |
| Barrier Orb | EQUIP a destructible Barrier Orb. While equipped, REACTIVATE to pivot the wall or HOLD ALT FIRE to rotate. FIRE to place a destructible wall that fortifies after a delay. | barrier · 400 credits · 1 charge(s) · 32 m cast cap |
| Resurrection | EQUIP Resurrection. FIRE on a targeted dead ally to resurrect them. | Reference only |

## Reyna · Duelist

| Ability | Game usage | Lab behavior and budget |
| --- | --- | --- |
| Devour | INSTANTLY consume a Soul Orb to heal. Excess healing is converted into overheal. While ULTIMATE is active, Devour auto-casts. | Reference only |
| Dismiss | INSTANTLY consume a Soul Orb to briefly become intangible. REACTIVATE to cancel early. While ULTIMATE is active, also gain invisibility. | Reference only |
| Leer | EQUIP a destructible Leer. FIRE to send. After a delay, form, nearsighting enemies looking at it. | flash · 250 credits · 1 charge(s) · 32 m cast cap |
| Empress | INSTANTLY gain empress. Empress grants combat stim, endless Soul Orb consumption, and permanent overheal. | Reference only |

## Omen · Controller

| Ability | Game usage | Lab behavior and budget |
| --- | --- | --- |
| Paranoia | EQUIP Paranoia. FIRE to send it forward. Applies nearsight and deafens all players. | flash · 250 credits · 1 charge(s) · 25 m cast cap |
| Dark Cover | ENTER Shadow Vision. REACTIVATE to cast a smoke. HOLD FIRE/ALT FIRE to adjust distance. RELOAD to toggle view. | smoke · 150 credits · 2 charge(s) · first charge free · 80 m cast cap · 40 s refill |
| Shrouded Step | EQUIP a Shrouded Step. FIRE to briefly channel, then teleport to a targeted location. | entry · 100 credits · 1 charge(s) · 15 m cast cap |
| From the Shadows | EQUIP a tactical map. FIRE to begin a teleport to a selected location. While teleporting, Omen appears as a destructible shade at the destination. REACTIVATE to cancel. | Reference only |

## Jett · Duelist

| Ability | Game usage | Lab behavior and budget |
| --- | --- | --- |
| Updraft | INSTANTLY propel high into the air. | entry · 150 credits · 1 charge(s) · 12 m cast cap |
| Tailwind | INSTANTLY prepare a dash. REACTIVATE to dash forward or in your movement direction. Resets every two kills. | entry · 0 credits · 1 charge(s) · first charge free · 25 m cast cap |
| Cloudburst | INSTANTLY throw a cloud. Forms into a brief smoke on any surface or after a delay. HOLD ACTIVATE to steer towards your crosshair. | smoke · 200 credits · 1 charge(s) · 23 m cast cap |
| Blade Storm | INSTANTLY access five accurate throwing knives that deal lethal damage with direct hits to the head. FIRE to shoot. On kills, refresh your knives. ALT FIRE to throw all remaining knives without a refresh. | Reference only |
| Drift | HOLD JUMP while falling to glide. | Reference only |
