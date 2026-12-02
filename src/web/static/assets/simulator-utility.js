/* Tactics model uses authored ability roles and the published game icon inventory. */
const ChampionsUtility = (() => {
  const effects = {
    smoke: { color: "#b295ff", label: "cuts a sightline" },
    wall: { color: "#65cfc3", label: "screens a lane" },
    recon: { color: "#68ddeb", label: "checks for defenders" },
    clear: { color: "#68ddeb", label: "clears close corners" },
    flash: { color: "#ffe3a0", label: "blinds the next angle" },
    disrupt: { color: "#ffa075", label: "disrupts the players holding the lane" },
    denial: { color: "#fa857f", label: "denies the crossing" },
    trap: { color: "#c4a4fc", label: "watches for a flank" },
    barrier: { color: "#74e2d9", label: "blocks the approach" },
    entry: { color: "#9ce6ff", label: "bursts through the choke" },
    support: { color: "#91dba3", label: "supports the next swing" },
    ultimate: { color: "#f3c873", label: "commits an ultimate" },
  };
  const groups = {
    smoke: ["Dark Cover", "Sky Smoke", "Nebula", "Ruse", "Cove", "Poison Cloud", "Cloudburst", "Cyber Cage", "Waveform"],
    wall: ["High Tide", "Toxic Screen", "Fast Lane", "Blaze", "Contingency"],
    recon: ["Recon Bolt", "Haunt", "ZERO/point", "Spycam", "Owl Drone", "Stealth Drone"],
    clear: ["Prowler", "Trailblazer", "Boom Bot", "Wingman", "FAKEOUT"],
    flash: ["Flashpoint", "FLASH/drive", "Guiding Light", "Curveball", "BLINDSIDE", "Dizzy", "Paranoia", "Leer", "Arc Rose", "Flashbulb"],
    disrupt: ["Fault Line", "Relay Bolt", "Nova Pulse", "Gravity Well", "Seize", "GravNet", "Storm Surge", "Special Delivery", "Saturate", "Undercut", "Meddle", "Displacement", "Chokehold"],
    denial: ["Aftershock", "Nanoswarm", "Snake Bite", "Incendiary", "Mosh Pit", "Hot Hands", "Paint Shells", "Slow Orb", "Shock Bolt", "FRAG/ment", "Guided Salvo", "Razorvine", "M-pulse"],
    trap: ["Trapwire", "Trademark", "Sonic Sensor", "ALARMBOT", "TURRET", "Shear", "Interceptor"],
    barrier: ["Barrier Mesh", "Barrier Orb"],
    entry: ["Tailwind", "Updraft", "Blast Pack", "High Gear", "Lightspeed", "GATECRASH", "Shrouded Step", "Flow"],
    support: ["Stim Beacon", "Harmonize"],
  };
  const category = new Map(Object.entries(groups).flatMap(([kind, names]) => names.map((name) => [name, kind])));
  const openingUltimates = new Set(["Run it Back", "Rolling Thunder", "Nightfall", "Cosmic Divide",
    "Viper's Pit", "Lockdown", "Reckoning", "Convergent Paths", "DIMENSIONAL DRIFT", "Steel Garden",
    "Bassquake", "NULL/cmd", "Seekers", "Showstopper", "Armageddon", "Overdrive", "Suspension",
    "Tour De Force", "Blade Storm", "Hunter's Fury", "Orbital Strike", "Annihilation", "Kill Contract"]);
  const weaponUltimates = new Set(["Overdrive", "Tour De Force", "Blade Storm", "Kill Contract"]);
  const lethalUltimates = new Set(["Showstopper", "Hunter's Fury", "Orbital Strike", "Armageddon", "Annihilation"]);
  const damageAbilities = new Set([
    "Paint Shells", "Boom Bot", "Shock Bolt", "Incendiary", "Snake Bite", "Nanoswarm",
    "Aftershock", "Guided Salvo", "Mosh Pit", "FRAG/ment", "Hot Hands", "Blaze", "Razorvine", "M-pulse",
  ]);
  const weaponAbility = new Set(["Headhunter"]);
  const stationary = new Set(["Sky Smoke", "Nebula", "Ruse", "Waveform", "Guided Salvo",
    "Barrier Orb", "Barrier Mesh", "Gravity Well", "Nova Pulse", "Arc Rose", "Spycam", "Nanoswarm"]);
  const guided = new Set(["Guiding Light", "Trailblazer", "Owl Drone", "Stealth Drone", "Prowler", "Boom Bot", "Wingman", "FAKEOUT"]);
  // Per-charge shop prices. Signatures with purchasable extra charges are listed too.
  const prices = {
    Aftershock: 200, Flashpoint: 250, "Stim Beacon": 200, Incendiary: 250, "Sky Smoke": 100, Nebula: 150,
    Meddle: 250, Ruse: 150, Trademark: 200, Trapwire: 200, "Cyber Cage": 100,
    "Barrier Mesh": 400, "Sonic Sensor": 200, Prowler: 250, Seize: 200, "Mosh Pit": 250,
    Wingman: 300, "High Tide": 300, "Storm Surge": 200, Contingency: 200, Undercut: 200,
    Cloudburst: 200, Updraft: 150, "FRAG/ment": 200, "FLASH/drive": 250, Nanoswarm: 200,
    ALARMBOT: 200, "M-pulse": 250, Harmonize: 200, Waveform: 100, "Fast Lane": 300,
    "Relay Bolt": 200, "Shrouded Step": 100, Paranoia: 250, "Dark Cover": 150, Blaze: 150,
    "Hot Hands": 200, Curveball: 250, "Boom Bot": 300, "Blast Pack": 200, Leer: 250,
    "Barrier Orb": 400, "Slow Orb": 200, Trailblazer: 300, "Guiding Light": 250,
    "Owl Drone": 400, "Shock Bolt": 150, "Stealth Drone": 400, "Special Delivery": 200,
    "Guided Salvo": 150, Chokehold: 200, "Snake Bite": 300, "Poison Cloud": 200, Razorvine: 150,
    Shear: 200, FAKEOUT: 100, BLINDSIDE: 250, GATECRASH: 150, Headhunter: 100,
  };
  const extraCharges = {
    "Dark Cover": 2, "Sky Smoke": 3, Nebula: 2, Ruse: 2, Waveform: 2, Nanoswarm: 2, Trapwire: 2,
    "Cyber Cage": 2, "Blast Pack": 2, "Shock Bolt": 2, "Guiding Light": 2, "FLASH/drive": 2, Headhunter: 4,
  };
  const freeFirst = new Set(["Dark Cover", "Sky Smoke", "Nebula", "Ruse", "Waveform", "Curveball", "Guiding Light"]);
  const recharge = { "Dark Cover": 40, "Recon Bolt": 50, Haunt: 50 };
  const buySetup = new Set(["Trapwire", "Cyber Cage", "Spycam", "ALARMBOT", "TURRET", "Nanoswarm", "Trademark"]);
  const controlled = { "Owl Drone": { range: 23, seconds: 7 }, Trailblazer: { range: 24, seconds: 6 },
    "Stealth Drone": { range: 22, seconds: 6 } };
  const ranges = {
    "Dark Cover": 80, "Sky Smoke": 55, Waveform: 55.5, Ruse: 55, Nebula: 100, "Guided Salvo": 45,
    Paranoia: 25, "Recon Bolt": 100, Haunt: 36, Prowler: 32, "Boom Bot": 24,
    "Guiding Light": 45, "ZERO/point": 50, "Rolling Thunder": 40, "Fault Line": 64,
    Updraft: 12, "Shrouded Step": 15, Cloudburst: 23, "Poison Cloud": 35, Cove: 35,
    Spycam: 20, Trapwire: 14, "Cyber Cage": 18, ALARMBOT: 12, TURRET: 14, Nanoswarm: 25,
  };
  const placedOnGround = new Set(["Nanoswarm", "Alarmbot", "ALARMBOT", "TURRET", "Trapwire", "Trademark",
    "Barrier Orb", "Barrier Mesh", "Incendiary", "Snake Bite", "Hot Hands", "Mosh Pit", "FRAG/ment",
    "Aftershock", "Paint Shells", "Slow Orb", "Razorvine", "Stim Beacon"]);
  const buyLimits = { Pistol: 4, Eco: 3, "Half-buy": 6, "Force buy": 7, Bonus: 7, "Full buy": 13, "Overtime buy": 13 };
  const gunPrices = {
    Classic: 0, Shorty: 300, Frenzy: 450, Ghost: 500, Sheriff: 800,
    Marshal: 950, Stinger: 1100, Spectre: 1600, Judge: 1850,
    Bulldog: 2050, Guardian: 2250, Outlaw: 2400,
    Phantom: 2900, Vandal: 2900, Odin: 3200, Operator: 4700,
  };
  const shieldPrices = { none: 0, light: 400, regen: 650, heavy: 1000 };
  const isRifle = (gun) => gun === "Vandal" || gun === "Phantom";
  const sniperAgents = new Set(["jett", "chamber", "raze", "neon", "yoru"]);
  const odinAgents = new Set(["sova", "fade", "cypher", "killjoy"]);
  const closeAgents = new Set(["viper", "omen", "brimstone", "jett", "chamber", "raze"]);
  const precisionWeapons = new Set(["Vandal", "Phantom", "Sheriff", "Guardian", "Ghost", "Marshal",
    "Outlaw", "Headhunter", "Blade Storm", "Tour De Force"]);
  const signatureAbility = ({ name, slot }) => (slot === "Ability2" && !Object.hasOwn(prices, name))
    || freeFirst.has(name);
  const roundReset = (number) => number === 1 || number === 13 || number > 24;

  function buyRound(stats, round, previous) {
    const pistol = round.number === 1 || round.number === 13;
    const overtime = round.number > 24;
    return stats.map((team, side) => {
      const saved = roundReset(round.number) ? null : previous?.[side];
      const bonus = [3, 15].includes(round.number) && saved?.players.filter(({ gun }) => gun === "Spectre").length >= 3;
      let opCount = 0;
      const players = team.map(({ agent }, index) => {
        const prior = saved?.players[index];
        const credits = prior?.credits ?? (overtime ? 5000 : 800);
        const savedGun = prior?.gun || "Classic";
        const pickRifle = (round.number + index + side) % 3 ? "Vandal" : "Phantom";
        let choice = "Classic";
        if (pistol) {
          const slot = (index + side) % 5;
          if (slot === 0) choice = "Ghost";
          else if (slot === 1) choice = closeAgents.has(agent) && round.number % 2 === 1 ? "Shorty" : "Ghost";
          else if (slot === 2) choice = (round.number + index) % 2 === 0 ? "Frenzy" : "Ghost";
          else if (slot === 3 && credits >= 800 && (round.number + side) % 3 === 0) choice = "Sheriff";
        } else if (overtime) {
          choice = pickRifle;
        } else if (!bonus && (credits >= 3900 || isRifle(savedGun) || savedGun === "Operator" || savedGun === "Odin")) {
          if (!opCount && credits >= 5700 && sniperAgents.has(agent) && (side !== round.attack || (round.number + side) % 3 === 0)) {
            choice = "Operator";
          } else if (credits >= 4600 && side !== round.attack && odinAgents.has(agent) && (round.number + index) % 5 === 0) {
            choice = "Odin";
          } else {
            choice = pickRifle;
          }
        } else if (bonus && !isRifle(savedGun)) {
          choice = credits >= 3400 && (round.number + index) % 4 === 0 ? "Outlaw" : credits >= 2000 ? "Spectre" : "Classic";
        } else if (credits >= 3600 && (round.number + index) % 3 === 0) choice = "Outlaw";
        else if (credits >= 3450 && (round.number + index) % 3 === 1) choice = "Guardian";
        else if (credits >= 3250) choice = "Bulldog";
        else if (credits >= 2950 && closeAgents.has(agent) && (round.number + index) % 4 === 0) choice = "Judge";
        else if (credits >= 2700) choice = "Spectre";
        else if (credits >= 2250) choice = "Stinger";
        else if (credits >= 2050 && sniperAgents.has(agent) && (round.number + index) % 2 === 0) choice = "Marshal";
        else if (credits >= 1800) choice = "Sheriff";
        else if (credits >= 1200 && closeAgents.has(agent) && (round.number + index) % 4 === 0) choice = "Shorty";
        const gun = gunPrices[savedGun] >= gunPrices[choice] ? savedGun : choice;
        if (gun === "Operator") opCount++;
        const weaponCost = gun === savedGun ? 0 : gunPrices[gun];
        const afterWeapon = credits - weaponCost;
        const mainBuy = gunPrices[gun] >= 2250;
        const wantedShield = mainBuy && afterWeapon >= 1350 ? "heavy"
          : mainBuy && afterWeapon >= 650 ? "regen"
            : gunPrices[gun] >= 1100 && afterWeapon >= 400 ? "light" : "none";
        const savedShield = prior?.shield || "none";
        const shield = shieldPrices[savedShield] >= shieldPrices[wantedShield] ? savedShield : wantedShield;
        const armorCost = shield === savedShield ? 0 : shieldPrices[shield];
        const cap = mainBuy ? 1100 : pistol ? 550 : gunPrices[gun] >= 1100 ? 650 : 350;
        const budget = Math.min(afterWeapon - armorCost, cap);
        const charges = { ...prior?.charges };
        const carriedCharges = Object.values(charges).reduce((total, count) => total + count, 0);
        let utilityCost = 0;
        for (const ability of ChampionsAbilityCatalog[agent] || []) {
          const { name } = ability;
          if ((!category.has(name) && !weaponAbility.has(name)) || ability.slot === "Ultimate") continue;
          const signature = signatureAbility(ability);
          const cost = prices[name] ?? (signature ? 0 : 200);
          let count = Math.max(charges[name] || 0, Number(signature));
          const capacity = extraCharges[name] || 1;
          while (count < capacity && utilityCost + cost <= budget) {
            count++;
            utilityCost += cost;
          }
          charges[name] = count;
        }
        let spent = weaponCost + armorCost + utilityCost;
        let sidearm = (!pistol && prior?.sidearm === "Shorty") ? "Shorty" : "Classic";
        if (!pistol && sidearm !== "Shorty"
          && (["Operator", "Outlaw", "Marshal"].includes(gun) || (closeAgents.has(agent) && (round.number + index) % 3 === 0))
          && credits - spent >= 600) {
          sidearm = "Shorty";
          spent += 300;
        }
        return { gun, sidearm, credits, shield, carried: gun === savedGun && gun !== "Classic", carriedCharges,
          charges, spent };
      });
      const label = pistol ? "Pistol" : overtime ? "Overtime buy" : players.every(({ gun }) => gunPrices[gun] >= 2250) ? "Full buy"
        : bonus ? "Bonus" : players.some(({ gun }) => gunPrices[gun] >= 1600) ? "Force buy"
          : players.some(({ gun }) => gunPrices[gun] >= 800) ? "Half-buy" : "Eco";
      const credits = Math.round(players.reduce((total, player) => total + player.credits, 0) / players.length);
      return { label, credits, players, losses: saved?.losses || 0 };
    });
  }

  function settleRound(round, buys, replay) {
    return buys.map((buy, side) => {
      const losses = side === round.winner ? 0 : buy.losses + 1;
      const detonated = replay.ended?.reason === "detonation" || (!replay.ended && replay.planted
        && round.winner === round.attack && ["detonate", "save"].includes(round.finish));
      const players = buy.players.map((player, index) => {
        const survived = !replay.kills.some((kill) => kill.side !== side && kill.victim === index);
        const kills = replay.kills.filter((kill) => kill.side === side && kill.killer === index).length;
        const savedOnLoss = survived && (side === round.attack ? !replay.planted : detonated);
        const reward = !losses ? 3000 : savedOnLoss ? 1000 : [1900, 2400, 2900][Math.min(losses, 3) - 1];
        const plant = replay.planted && side === round.attack ? 300 : 0;
        return { credits: Math.min(9000, player.credits - player.spent + reward + kills * 200 + plant),
          gun: survived ? player.gun : "Classic", sidearm: survived ? player.sidearm : "Classic",
          shield: survived ? player.shield : "none", charges: replay.unusedCharges[side][index] };
      });
      return { losses, players };
    });
  }
  const kinds = (...names) => names;
  const iconUrl = (agent, ability) =>
    `/vct-images/radar/abilities/${agent}-${ability.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.png`;

  function assignments(lines, agents) {
    const roster = lines.map(({ agent }, index) => ({ index, role: agents[agent]?.role }));
    const lead = roster.find(({ role }) => role === "Duelist")?.index ?? 0;
    const support = roster.find(({ role, index }) => index !== lead && role === "Initiator")?.index
      ?? roster.find(({ index }) => index !== lead).index;
    const lurk = roster.find(({ role, index }) => index !== lead && index !== support && role === "Sentinel")?.index
      ?? roster.filter(({ index }) => index !== lead && index !== support).at(-1).index;
    const split = [support, roster.find(({ index }) => ![lead, support, lurk].includes(index)).index];
    return { lead, support, lurk, split };
  }

  function pathLength(path) {
    return path.slice(1).reduce((length, point, i) =>
      length + Math.hypot(point[0] - path[i][0], point[1] - path[i][1]), 0);
  }

  function playbook(map, original, layout, lane, alternate, lines, roles, points, terrain, offset) {
    const round = { ...original, kills: [] };
    const shots = [];
    const misses = new Set();
    const abilityKills = new Map();
    let defuse;
    const spike = terrain.snap(ChampionsTactics.spikePosition(lane, round));
    const living = (side, index) => !round.kills.some((kill) => kill.side !== side && kill.victim === index);
    const roundEvents = [];
    const activeWeaponUlt = (side, index) => roundEvents.findLast((ev) => ev.side === side
      && ev.index === index && weaponUltimates.has(ev.name));
    function weaponMeta(side, killer, gun, gap, origin, impact, victim) {
      const sidearm = round.buys[side].players[killer].sidearm;
      const agent = lines[side][killer].agent;
      const ult = activeWeaponUlt(side, killer);
      let weapon = gun;
      let weaponKind = "weapon";
      let weaponIcon = `/vct-images/radar/loadout/${gun.toLowerCase()}.png`;
      if (ult) {
        weapon = ult.name;
        weaponKind = "ultimate";
        weaponIcon = iconUrl(ult.agent, ult.name);
      } else if (agent === "chamber" && (unusedCharges[side][killer].Headhunter || 0) > 0
        && (gun === "Classic" || gun === "Shorty" || ((gun === "Operator" || gun === "Marshal") && gap <= 12 * scale)
          || (round.number % 3 === 0 && gap >= 12 * scale))) {
        unusedCharges[side][killer].Headhunter--;
        weapon = "Headhunter";
        weaponKind = "ability";
        weaponIcon = iconUrl("chamber", "Headhunter");
      } else if (sidearm === "Shorty" && gap <= 4.8 * scale) {
        weapon = "Shorty";
        weaponKind = "weapon";
        weaponIcon = "/vct-images/radar/loadout/shorty.png";
      }
      const hsThreshold = ["Vandal", "Guardian", "Sheriff", "Headhunter", "Blade Storm"].includes(weapon) ? 6 : 4;
      const hsRoll = (Math.round(origin[0] * 7 + impact[1] * 11) + killer * 3 + victim + round.number) % 10;
      const headshot = precisionWeapons.has(weapon) && hsRoll < hsThreshold;
      return { weapon, weaponKind, weaponIcon, headshot };
    }
    function resolveContact(phase, time, positions, canShoot, context = {}) {
      const seconds = context.seconds ?? ChampionsSmokes.now(round, phase, time);
      const secondsLeft = context.secondsLeft ?? (1 - time) * ChampionsTactics.phaseDuration(round, phase);
      if (phase === 3 && round.planted && (round.skirmish || round.winner !== round.attack) && spike) {
        const side = 1 - round.attack;
        const inReach = (index) => living(side, index)
          && !context.flushed?.[side]?.[index]
          && Math.hypot(...positions[side][index].map((value, axis) => value - spike[axis])) <= 2.5 * scale;
        if (defuse && !inReach(defuse.index)) defuse = null;
        if (!defuse) {
          let canStick = true;
          if (round.skirmish) {
            const threatWatchingSpike = positions[round.attack].some((pt, slot) => living(round.attack, slot)
              && Math.hypot(pt[0] - spike[0], pt[1] - spike[1]) <= 15 * scale
              && ChampionsMovement.shotIsClear(terrain, pt, spike, context.screens || [], 15 * scale));
            const allyCovering = positions[side].filter((pt, slot) => living(side, slot)
              && Math.hypot(pt[0] - spike[0], pt[1] - spike[1]) <= 10 * scale).length >= 2;
            canStick = !threatWatchingSpike || allyCovering || secondsLeft <= 10.5;
          }
          if (canStick) {
            const index = positions[side].findIndex((_, index) => inReach(index));
            if (index >= 0) defuse = { index, start: time };
          }
        }
        round.defusing = defuse?.index;
        if (defuse && (time - defuse.start) * ChampionsTactics.phaseDuration(round, phase) >= 7) {
          round.ended = { phase, time, reason: "defuse", winner: side };
          return;
        }
      }
      const last = shots.at(-1);
      const tradeWindow = round.skirmish && context.recentKills?.some((k) => seconds - k.seconds <= 3.0);
      const cooldown = round.skirmish ? (tradeWindow ? .016 : .032) : .04;
      if (last?.phase === phase && time - last.time < cooldown) return;
      const winnerAlone = !round.skirmish && round.kills.filter(({ side }) => side !== round.winner).length === 4;
      if (round.skirmish && phase > 0) {
        for (const ev of roundEvents) {
          if (ev.phase !== phase) continue;
          const isUltDamage = lethalUltimates.has(ev.name);
          const isBasicDamage = damageAbilities.has(ev.name) || ev.name === "TURRET";
          if (!isUltDamage && !isBasicDamage) continue;
          if (winnerAlone && ev.side !== round.winner) continue;
          const castSeconds = ChampionsSmokes.now(round, ev.phase, ev.time);
          if (seconds < castSeconds || seconds - castSeconds > 4.5) continue;
          const maxHits = isUltDamage ? 3 : 2;
          if ((abilityKills.get(ev) || 0) >= maxHits) continue;
          const hitRadius = (isUltDamage ? 7.5 : 4.5) * scale;
          const piercesWalls = ["Hunter's Fury", "Orbital Strike", "Armageddon"].includes(ev.name);
          const victim = positions[1 - ev.side].findIndex((pt, idx) => living(1 - ev.side, idx)
            && Math.hypot(ev.landing[0] - pt[0], ev.landing[1] - pt[1]) <= hitRadius
            && (piercesWalls || terrain.clear(ev.landing, pt)));
          if (victim < 0) continue;
          abilityKills.set(ev, (abilityKills.get(ev) || 0) + 1);
          const impact = positions[1 - ev.side][victim];
          const shot = {
            side: ev.side, killer: ev.index, victim, assist: null, phase, time,
            origin: ev.landing, impact,
            weapon: ev.name, weaponKind: isUltDamage ? "ultimate" : "ability",
            weaponIcon: iconUrl(ev.agent, ev.name), headshot: false,
          };
          shots.push(shot);
          round.kills.push({
            ...shot,
            text: `${lines[ev.side][ev.index].player.name} eliminated ${lines[1 - ev.side][victim].player.name} (${ev.name})`,
          });
          if (round.kills.filter((kill) => kill.side === ev.side).length === 5
            && (ev.side === round.attack || phase < 3 || !round.planted)) {
            round.ended = { phase, time, reason: "elimination", winner: ev.side };
          }
          return shot;
        }
      }
      const shootable = [0, 1].map((s) => Array.from({ length: 5 }, (_, k) =>
        Array.from({ length: 5 }, (_, v) => canShoot(s, k, v))));
      let best;
      for (const side of round.skirmish ? [round.attack, 1 - round.attack] : [round.winner, 1 - round.winner]) {
        // The bracket has already resolved the round. The last player on the
        // winning side can take fire, but cannot be eliminated in the replay.
        const miss = winnerAlone && side !== round.winner;
        for (const [killer, origin] of positions[side].entries()) {
          if (phase === 3 && side !== round.attack && killer === defuse?.index) continue;
          for (const [victim, impact] of positions[1 - side].entries()) {
            const key = `${phase}:${side}:${killer}:${victim}`;
            if (miss && misses.has(key)) continue;
            if (!shootable[side][killer][victim]) continue;
            const skill = lines[side][killer].player.skill ?? .5;
            const gap = Math.hypot(origin[0] - impact[0], origin[1] - impact[1]);
            const gun = round.buys[side].players[killer].gun;
            const shield = round.buys[side].players[killer].shield;
            const ult = activeWeaponUlt(side, killer);
            let firepower = 0;
            let tactical = 0;
            let crossfireAlly = null;
            if (round.skirmish) {
              if (ult) firepower = ult.name === "Tour De Force" ? 4.0 : 3.5;
              else if (gun === "Operator") firepower = gap >= 12 * scale ? 4.0 : 1.0;
              else if (gun === "Odin") firepower = gap <= 20 * scale ? 3.5 : 2.1;
              else if (isRifle(gun)) firepower = 3.2;
              else if (gun === "Outlaw") firepower = gap >= 10 * scale ? 2.9 : 1.1;
              else if (gun === "Guardian") firepower = gap >= 12 * scale ? 2.8 : 2.0;
              else if (gun === "Bulldog") firepower = 2.2;
              else if (gun === "Judge") firepower = gap <= 8 * scale ? 3.4 : -1.4;
              else if (gun === "Spectre" || gun === "Stinger") {
                firepower = gap <= 12 * scale ? 2.6 : gap <= 20 * scale ? .6 : -1.2;
              } else if (gun === "Marshal") firepower = gap >= 14 * scale ? 2.2 + (skill - .5) * 1.5 : .4;
              else if (gun === "Sheriff") firepower = 1.6 + (skill - .5) * 2;
              else if (gun === "Frenzy" || gun === "Ghost") firepower = gap <= 16 * scale ? 1.1 : .2;
              else if (gun === "Shorty" || round.buys[side].players[killer].sidearm === "Shorty") {
                firepower = gap <= 5.5 * scale ? 2.1 : -.6;
              } else firepower = gap <= 8 * scale ? .4 : -.4;
              firepower += shieldPrices[shield] / 500;

              const executingBehindUtility = side === round.attack && phase === 2
                && roundEvents.some((ev) => ev.side === side && ev.phase === 2
                  && ["smoke", "wall", "flash", "disrupt"].includes(ev.kind)
                  && (seconds - ChampionsSmokes.now(round, ev.phase, ev.time)) <= 5
                  && Math.hypot(ev.landing[0] - impact[0], ev.landing[1] - impact[1]) <= 22 * scale);

              if (!context.moving?.[side]?.[killer]) tactical -= 1.5;
              else if (context.entryBurst?.[side]?.[killer]) tactical -= 1.6;
              else if (executingBehindUtility) tactical -= .5;
              else if (isRifle(gun)) tactical += 1.0;

              if (context.disrupted?.[side]?.[killer]) tactical += 3.5;
              if (context.disrupted?.[1 - side]?.[victim]) tactical -= 3.8;
              if (context.flushed?.[1 - side]?.[victim]) tactical -= 2.8;
              if (context.scanned?.[1 - side]?.[victim]) tactical -= 2.4;

              crossfireAlly = positions[side].findIndex((_, ally) => ally !== killer && shootable[side][ally][victim]);
              if (crossfireAlly >= 0) tactical -= 2.4;
              else crossfireAlly = null;

              if (context.recentKills?.some((k) => k.side !== side && k.killer === victim && seconds - k.seconds <= 3.0)) {
                tactical -= 2.6;
              }
            }
            const reaction = round.skirmish ? round.skirmish.random() * 5.5 : 0;
            const cost = gap - skill * 8 - firepower + tactical + reaction + (round.skirmish || side === round.winner ? 0 : 1);
            if (best && cost >= best.cost) continue;
            best = { side, killer, victim, origin, impact, gap, gun, cost, miss, key, crossfireAlly };
          }
        }
      }
      if (!best) return;
      const { side, killer, victim, origin, impact, gap, gun, miss, key, crossfireAlly } = best;
      let assist = crossfireAlly;
      if (round.skirmish && assist == null) {
        const helper = roundEvents.findLast((ev) => ev.side === side && ev.index !== killer
          && ev.phase === phase && ["flash", "disrupt", "recon", "denial", "smoke", "clear"].includes(ev.kind)
          && (seconds - ChampionsSmokes.now(round, ev.phase, ev.time)) <= 6
          && Math.hypot(ev.landing[0] - impact[0], ev.landing[1] - impact[1]) <= 18 * scale);
        if (helper) assist = helper.index;
      }
      const meta = miss ? {
        weapon: gun,
        weaponKind: "weapon",
        weaponIcon: `/vct-images/radar/loadout/${gun.toLowerCase()}.png`,
        headshot: false,
      } : weaponMeta(side, killer, gun, gap, origin, impact, victim);
      const shot = { side, killer, victim, assist, phase, time, origin, impact, ...meta };
      shots.push(shot);
      if (miss) misses.add(key);
      else {
        round.kills.push({ ...shot,
          text: `${lines[side][killer].player.name} eliminated ${lines[1 - side][victim].player.name} (${meta.weapon})` });
        if (round.kills.filter((kill) => kill.side === side).length === 5
          && (side === round.attack || phase < 3 || !round.planted)) {
          round.ended = { phase, time, reason: "elimination", winner: side };
        }
      }
      return shot;
    }
    const movement = ChampionsMovement.create(map, round, roles, terrain, offset, resolveContact);
    const { main, link, back, target, linkName, backName } = lane;
    const launch = round.plan === "Split" || round.plan === "Mid to" ? link : main;
    const insideEntry = launch.map((value, axis) => value * .65 + target[axis] * .35);
    const midHit = round.plan === "Split" || round.plan === "Mid to";
    const openingTarget = round.plan === "Fake" ? alternate.main : midHit ? layout.mid : main;
    const openingName = round.plan === "Fake" ? `${round.alternate} main` : midHit ? "mid" : `${round.site} main`;
    const requests = [];
    const uses = [new Map(), new Map()];
    const spent = [0, 0];
    const usedBy = lines.map((team) => team.map(() => 0));
    const unusedCharges = round.buys.map(({ players }) => players.map(({ charges }) => ({ ...charges })));
    const scale = ChampionsAbilityGeometry.scaleFor(map);
    const attack = round.attack;
    const defend = 1 - attack;
    const omnidirectionalFlashes = new Set(["Leer", "Dizzy", "Paranoia"]);
    let spikeDenialCast = false;

    function cast(side, phase, time, desired, landing, area, preferred, smoke, options = {}) {
      const buy = round.buys[side].label;
      const limit = buyLimits[buy];
      if (spent[side] >= limit && !desired.includes("ultimate")) return false;
      const seconds = ChampionsSmokes.now(round, phase, time);
      const isLiving = (s, idx) => !round.kills.some((kill) => kill.side !== s && kill.victim === idx
        && (kill.phase < phase || (kill.phase === phase && kill.time <= time)));
      if (smoke) {
        const alreadyCovered = roundEvents.some((event) => event.side === side && event.smokeTiming?.ends > seconds
          && event.area === smoke.spot.name);
        const enemyIsNear = lines[1 - side].some((_, index) => isLiving(1 - side, index)
          && Math.hypot(...movement.position(1 - side, index).map((value, axis) => value - landing[axis])) <= 24 * scale);
        if (alreadyCovered || (smoke.pressure && !enemyIsNear)) return false;
      }
      if (options.spikeDenial) {
        if (spikeDenialCast) return false;
        const defenderPressuring = lines[defend].some((_, idx) => isLiving(defend, idx)
          && Math.hypot(...movement.position(defend, idx).map((v, axis) => v - landing[axis])) <= 11 * scale);
        if (!defenderPressuring) return false;
      }
      const isFakeOpening = phase === 1 && side === attack && round.plan === "Fake";
      const candidates = lines[side].flatMap(({ agent, player }, index) => {
        if (usedBy[side][index] >= (limit >= 6 ? 6 : 3)) return [];
        if (!isLiving(side, index)) return [];
        const holds = roundEvents.filter((event) => event.side === side && event.index === index && event.phase === phase && event.hold);
        if (holds.some((event) => event.time <= time && event.time + event.hold > time)) return [];
        const origin = movement.position(side, index);
        return (ChampionsAbilityCatalog[agent] || []).flatMap(({ name, slot }) => {
          if (phase === 0 && !buySetup.has(name)) return [];
          const kind = slot === "Ultimate" && openingUltimates.has(name) && points[side][index] >= 7
            ? "ultimate" : category.get(name);
          const priority = desired.indexOf(kind);
          if (priority < 0 || (preferred != null && phase === 0 && index !== preferred)) return [];
          if (phase && ["smoke", "wall"].includes(kind) && !smoke) return [];
          if (smoke?.entry && name !== "Cloudburst") return [];
          if (smoke && !smoke.entry && name === "Cloudburst") return [];
          if (kind === "entry" && index !== preferred) return [];
          const history = uses[side].get(`${index}:${name}`) || [];
          const cooldown = recharge[name];
          const refills = cooldown && history.length ? Math.floor((seconds - history[0].seconds) / cooldown) : 0;
          const remaining = unusedCharges[side][index][name] || 0;
          const usedRefills = history.filter((cast) => cast.refilled).length;
          const refilled = refills > usedRefills && remaining < (extraCharges[name] || 1);
          if (kind !== "ultimate" && !remaining && !refilled) return [];
          if (smoke?.reserve) {
            // A default/fake must leave enough cover for the real execute. Count
            // only recharges that will have completed by the planned hit.
            const capacity = extraCharges[name] || 1;
            const futureRefills = cooldown ? Math.floor((smoke.neededBy - (history[0]?.seconds ?? seconds)) / cooldown) : 0;
            const available = Math.min(capacity, remaining - 1 + Math.max(0, futureRefills - usedRefills));
            if (available < smoke.reserve) return [];
          }
          let destination = landing;
          const placement = round.skirmish?.castPreference?.[side === attack ? "attack" : "defense"];
          if (phase === 2 && ["flash", "disrupt", "denial", "recon"].includes(kind)) {
            if (placement === "entry edge") destination = insideEntry;
            if (placement === "connector") destination = link;
          }
          if (round.skirmish && phase >= 1 && !smoke
            && (["denial", "disrupt", "clear", "barrier"].includes(kind) || lethalUltimates.has(name))) {
            const threat = movement.latestThreatNear?.(side, destination, 14 * scale, seconds);
            if (threat && Math.hypot(threat[0] - origin[0], threat[1] - origin[1]) / scale <= (ranges[name] ?? 32)) {
              destination = threat;
            }
          }
          if (smoke) destination = ChampionsSmokes.placement(map, name, smoke.spot, origin, terrain);
          else if (phase === 0) destination = terrain.setup(name, origin, side === defend ? main : lane.staging, usedBy[side][index]);
          else if (name === "Trapwire") {
            destination = terrain.setup(name, origin, landing, usedBy[side][index]);
            if (destination && Math.hypot(destination[0] - landing[0], destination[1] - landing[1]) > 6 * scale) return [];
          }
          else if (kind === "support") destination = origin;
          else if (placedOnGround.has(name)) {
            const snapped = terrain.snap(destination);
            if (!snapped || Math.hypot(snapped[0] - destination[0], snapped[1] - destination[1]) > 3) return [];
            destination = snapped;
          } else if (round.skirmish && phase >= 1 && kind === "flash" && !omnidirectionalFlashes.has(name)) {
            // Pop the flash deeper toward the enemy side of the choke so entry allies behind it are safe.
            const into = side === attack ? target : main;
            const dx = into[0] - destination[0], dy = into[1] - destination[1];
            const len = Math.hypot(dx, dy);
            if (len > .5) {
              const pop = [
                Math.max(2, Math.min(98, destination[0] + dx / len * 3.5 * scale)),
                Math.max(2, Math.min(98, destination[1] + dy / len * 3.5 * scale)),
              ];
              destination = terrain.snap(pop) || destination;
            }
          }
          if (!destination) return [];
          if (phase && ["Trapwire", "Spycam", "Arc Rose", "ALARMBOT", "TURRET", "Trademark"].includes(name)
            && !terrain.clear(origin, destination)) return [];
          const device = controlled[name];
          const path = device ? terrain.navigate(origin, destination) : null;
          const distance = Math.hypot(destination[0] - origin[0], destination[1] - origin[1]) / scale;
          const maxRange = ranges[name] ?? (["wall", "ultimate"].includes(kind) ? 85 : kind === "entry" ? 25 : 32);
          const hold = device ? device.seconds / ChampionsTactics.phaseDuration(round, phase) : 0;
          if (device ? (!path.length || pathLength(path) / scale > device.range
            || Math.hypot(path.at(-1)[0] - destination[0], path.at(-1)[1] - destination[1]) > 5
            || time + hold > .94) : distance > maxRange) return [];
          if (device && round.kills.some((kill) => kill.phase === phase && kill.side === side && kill.killer === index
            && kill.time > time && kill.time < time + hold)) return [];
          if (round.skirmish && phase >= 1 && !smoke && !options.spikeDenial) {
            const enemiesNear = lines[1 - side].filter((_, idx) => isLiving(1 - side, idx)
              && Math.hypot(...movement.position(1 - side, idx).map((v, axis) => v - destination[axis])) <= 22 * scale).length;
            const knownThreat = movement.latestThreatNear?.(side, destination, 22 * scale, seconds);
            if (!isFakeOpening && ["flash", "disrupt", "denial", "barrier"].includes(kind) && !enemiesNear && !knownThreat) return [];
            if (kind === "flash") {
              const directional = !omnidirectionalFlashes.has(name);
              let alliesAtRisk = 0;
              if (!["Leer", "Dizzy"].includes(name)) {
                const segDx = destination[0] - origin[0], segDy = destination[1] - origin[1];
                const segLenSq = segDx * segDx + segDy * segDy;
                for (let ally = 0; ally < 5; ally++) {
                  if (!isLiving(side, ally)) continue;
                  const rawPt = movement.position(side, ally);
                  const heading = movement.heading ? movement.heading(side, ally) : 0;
                  const pt = [rawPt[0] + Math.cos(heading) * .9 * scale, rawPt[1] + Math.sin(heading) * .9 * scale];
                  if (name === "Paranoia" && ally !== index && segLenSq > 1) {
                    const t = Math.max(0, Math.min(1, ((rawPt[0] - origin[0]) * segDx + (rawPt[1] - origin[1]) * segDy) / segLenSq));
                    const projX = origin[0] + t * segDx, projY = origin[1] + t * segDy;
                    if (t > .05 && Math.hypot(rawPt[0] - projX, rawPt[1] - projY) <= 4.5 * scale) {
                      alliesAtRisk++;
                      continue;
                    }
                  }
                  const gap = Math.hypot(destination[0] - pt[0], destination[1] - pt[1]);
                  if (gap > 11 * scale || !terrain.clear(destination, pt)) continue;
                  if (directional && movement.heading) {
                    const look = Math.atan2(destination[1] - pt[1], destination[0] - pt[0]);
                    const diff = Math.abs(Math.atan2(Math.sin(look - heading), Math.cos(look - heading)));
                    if (gap > 2.5 * scale && diff > Math.PI * .58) continue;
                  }
                  alliesAtRisk++;
                }
              }
              const enemiesInFlash = lines[1 - side].filter((_, idx) => {
                if (!isLiving(1 - side, idx)) return false;
                const pt = movement.position(1 - side, idx);
                return Math.hypot(destination[0] - pt[0], destination[1] - pt[1]) <= 11 * scale && terrain.clear(destination, pt);
              }).length;
              if (alliesAtRisk > 0 && enemiesInFlash < alliesAtRisk + 2) return [];
            }
          }
          return [{ side, index, agent, player, name, kind, priority, origin, destination, distance,
            refilled, hold, path }];
        });
      });
      const choice = round.skirmish?.castPreference?.[side === attack ? "attack" : "defense"];
      const cost = (candidate) => candidate.priority + (choice === "nearby" ? candidate.distance / 18
        : choice === "role" && candidate.index === preferred ? -2 : 0);
      candidates.sort((a, b) => cost(a) - cost(b)
        || Number(b.index === preferred) - Number(a.index === preferred)
        || usedBy[side][a.index] - usedBy[side][b.index] || a.distance - b.distance);
      const event = candidates[0];
      if (!event) return false;
      if (options.spikeDenial) spikeDenialCast = true;
      const { index, agent, name, kind } = event;
      const key = `${index}:${name}`;
      uses[side].set(key, [...(uses[side].get(key) || []), { seconds, refilled: event.refilled }]);
      usedBy[side][index]++;
      if (kind === "ultimate") points[side][index] = 0;
      else {
        spent[side]++;
        if (!event.refilled) unusedCharges[side][index][name]--;
      }
      const effect = effects[kind];
      const delivery = kind === "entry" ? "move" : event.hold ? "guided"
        : stationary.has(name) || ["trap", "barrier", "support", "ultimate", "wall"].includes(kind) ? "cast"
          : guided.has(name) ? "guided" : "travel";
      const smokeTiming = smoke ? ChampionsSmokes.timing({ ...event, delivery }, seconds) : null;
      roundEvents.push({
        ...event, phase, time, delivery: phase === 0 ? "cast" : delivery, landing: event.destination,
        area, smokeTiming,
        color: ChampionsAbilityGeometry.colors[agent] || effect.color,
        purpose: smoke ? smoke.use : phase === 0 ? "places utility before barriers drop"
          : event.hold ? "holds position and clears nearby angles"
          : name === "Recon Bolt" && event.distance >= 40 ? "fires a long recon lineup"
          : side === defend && ["flash", "disrupt", "denial"].includes(kind)
          ? "stalls the attack" : side === defend && kind === "recon" ? "checks for the attackers"
            : effect.label,
      });
      return true;
    }

    function queue(side, phase, time, rest) {
      const timing = round.skirmish?.utilityTiming?.[side === attack ? "attack" : "defense"] || 0;
      const adjusted = phase === 0 ? time : Math.max(.02, Math.min(.95, time + timing));
      requests.push({ side, phase, time: adjusted, rest });
    }
    const a = (phase, time, ...rest) => queue(attack, phase, time, rest);
    const d = (phase, time, ...rest) => queue(defend, phase, time, rest);
    function smokeRequests(phase, context) {
      for (const smoke of ChampionsSmokes.uses(map, round, context)) {
        (smoke.attack ? a : d)(phase, smoke.time, kinds(smoke.wall ? "wall" : "smoke"),
          smoke.spot.lip, smoke.spot.name, undefined, smoke);
      }
    }
    function perform(phase) {
      for (const request of requests.filter((item) => item.phase === phase).sort((a, b) => a.time - b.time)) {
        movement.moveTo(phase, request.time, roundEvents);
        if (round.ended) break;
        if (request.setup) {
          const setup = request.setup;
          const alive = !round.kills.some((kill) => kill.side === attack && kill.victim === setup.index
            && (kill.phase < phase || (kill.phase === phase && kill.time <= request.time)));
          const nearAttackers = lines[attack].some((_, index) => !round.kills.some((kill) =>
            kill.side === defend && kill.victim === index
            && (kill.phase < phase || (kill.phase === phase && kill.time <= request.time)))
            && Math.hypot(...movement.position(attack, index).map((value, axis) => value - setup.landing[axis])) <= 7 * scale);
          const smokeTiming = setup.name === "Cyber Cage"
            ? ChampionsSmokes.timing(setup, ChampionsSmokes.now(round, phase, request.time)) : null;
          if (alive && nearAttackers) roundEvents.push({ ...setup, setup, phase, time: request.time, smokeTiming,
            purpose: "activates the setup as attackers reach the choke" });
        } else cast(request.side, phase, request.time, ...request.rest);
      }
      movement.moveTo(phase, 1, roundEvents);
    }
    d(0, .68, kinds("trap", "recon", "smoke", "denial"), lane.target, "defender setup", roles[defend].lurk);
    d(0, .87, kinds("trap", "denial", "smoke", "recon"), lane.target, "defender setup", roles[defend].lurk);
    d(0, .94, kinds("denial", "trap", "smoke"), lane.target, "defender setup", roles[defend].lurk);
    a(0, .82, kinds("trap"), lane.staging, "attacker flank watch", roles[attack].lurk);
    const fast = round.plan === "Rush";
    const midPush = round.defense === "Fight mid";
    const aggressive = round.defense === "Take space" || midPush;
    const earlyFight = aggressive || round.defense === "Delay" || fast;
    a(1, .10, kinds("recon", "clear", "flash"),
      openingTarget, openingName, roles[attack].support);
    d(1, .12, aggressive ? kinds("recon", "clear", "flash") : kinds("trap", "recon"),
      midPush ? layout.mid : main, midPush ? "mid" : `${round.site} main`, roles[defend].support);
    if (earlyFight) {
      d(1, .30, aggressive ? kinds("flash", "disrupt", "clear") : kinds("denial", "barrier"),
        midPush ? layout.mid : launch, midPush ? "mid" : "the first choke");
      d(1, .56, kinds("denial", "disrupt", "barrier"), main, `${round.site} main`);
    }
    if (midHit || round.plan === "Fake") {
      a(1, .35, kinds("flash"), openingTarget, openingName);
      a(1, .62, kinds("clear", "flash", "disrupt"), openingTarget, openingName, roles[attack].support);
    } else if (!fast) {
      a(1, .55, kinds("trap", "clear"), alternate.main, `${round.alternate} main`, roles[attack].lurk);
    }

    smokeRequests(1, "opening");
    smokeRequests(2, "execute");
    d(2, .12, kinds("barrier"), launch, "the entry choke");
    a(2, .16, kinds("recon", "clear"), target, `${round.site} site`, roles[attack].support);
    d(2, .22, kinds("denial", "disrupt", "barrier"), main, `${round.site} main`);
    a(2, .30, kinds("flash", "disrupt", "support"), insideEntry, "just beyond the entry choke", roles[attack].support);
    a(2, .34, kinds("denial", "disrupt"), back, backName);
    if (round.number > 4) a(2, .33, kinds("ultimate"), target, `${round.site} site`, roles[attack].lead);
    a(2, .37, kinds("entry"), target, `${round.site} site`, roles[attack].lead);
    d(2, .42, kinds("flash", "disrupt", "denial"), link, linkName);
    if (round.number > 4) a(2, .45, kinds("ultimate"), target, `${round.site} site`);
    a(2, .56, kinds("clear", "support", "disrupt", "flash"), target, `${round.site} site`);
    d(2, .70, kinds("recon", "trap", "denial"), target, `${round.site} site`);

    perform(0);
    for (const setup of roundEvents.filter((event) => event.phase === 0 && event.side === defend
      && ["Nanoswarm", "Cyber Cage"].includes(event.name))) {
      const closest = Math.min(...[main, link, target].map(([x, y]) =>
        Math.hypot(setup.landing[0] - x, setup.landing[1] - y) / scale));
      if (closest > 10 || round.kills.some((kill) => kill.side === attack && kill.victim === setup.index && kill.phase < 2)) continue;
      requests.push({ side: defend, phase: 2, time: .48, setup });
    }

    perform(1);
    perform(2);
    if (round.planted) {
      const inPlantZone = !round.ended && spike && lines[attack].some((_, index) =>
        !round.kills.some((kill) => kill.side === defend && kill.victim === index && kill.phase <= 2)
        && Math.hypot(...movement.position(attack, index).map((value, axis) => value - spike[axis])) <= 6 * scale
        && (!round.skirmish || [0, 1, 2, 3, 4].every((second) => {
          const progress = 1 - second / ChampionsTactics.phaseDuration(round, 2);
          const { point } = ChampionsMovement.playback(movement.frames[2][attack][index], progress);
          return Math.hypot(point[0] - spike[0], point[1] - spike[1]) <= 3 * scale;
        })));
      if (!inPlantZone) {
        round.planted = false;
        round.postPlant = null;
      }
    }
    if (round.planted && !(round.finish === "save" && round.winner === attack)) {
      smokeRequests(3, "postplant");
      d(3, .10, kinds("recon", "clear"), target, `${round.site} site`, roles[defend].support);
      if (round.number > 4) d(3, .28, kinds("ultimate"), target, `${round.site} site`);
      d(3, .36, kinds("flash", "disrupt", "denial"), target, `${round.site} site`);
      for (const t of [.24, .46, .68]) {
        a(3, t, kinds("denial", "disrupt"), ChampionsTactics.spikePosition(lane, round), "the spike", undefined, undefined, { spikeDenial: true });
      }
      a(3, .56, kinds("flash", "denial"), back, backName);
    }
    perform(3);
    if (round.skirmish && !round.ended) {
      round.ended = { phase: 3, time: 1, reason: round.planted ? "detonation" : "time",
        winner: round.planted ? attack : defend };
    }
    perform(4);
    return { events: roundEvents, kills: round.kills, shots, unusedCharges, tracks: movement.frames, vision: movement.vision,
      stopped: movement.stoppedByPhase, planted: round.planted, ended: round.ended, defuse };
  }

  function planRound(map, agents, original, points, terrain = ChampionsMovement.openTerrain, offset = (point) => point) {
    const layout = ChampionsTactics.layouts[map.name];
    const roles = map.stats.map((lines) => assignments(lines, agents));
    return playbook(map.name, original, layout, ChampionsTactics.lanesFor(map.name, original.site),
      ChampionsTactics.lanesFor(map.name, original.alternate), map.stats, roles, points, terrain, offset);
  }

  return { iconUrl, buyRound, settleRound, planRound };
})();
