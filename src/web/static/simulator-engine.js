/* Fictional match model and the Champions Shanghai tournament bracket. */
const ChampionsSim = (() => {
  const roles = ["Duelist", "Controller", "Initiator", "Sentinel", "Flex"];
  const userId = "draft";
  const letters = ["A", "B", "C", "D"];
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const sum = (values) => values.reduce((total, value) => total + value, 0);

  function shuffle(values, random) {
    const output = [...values];
    for (let index = output.length - 1; index > 0; index--) {
      const other = Math.floor(random() * (index + 1));
      [output[index], output[other]] = [output[other], output[index]];
    }
    return output;
  }

  const hasLocal = (sources) => Array.isArray(sources)
    && sources.some((url) => typeof url === "string" && url.startsWith("/assets/"));

  function cardTier(player) {
    if (player.tier) return player.tier;
    const ovr = player.ovr ?? 75;
    return ovr >= 91 ? "icon" : ovr >= 85 ? "masters" : ovr >= 79 ? "gold" : "silver";
  }

  function offers(catalog, role, selected, random = Math.random) {
    const used = new Set(selected.map((player) => player.id));
    const candidates = catalog.players.filter((player) => !used.has(player.id) && player.image.length
      && (role === "Flex" || player.role === role));
    const tiers = ["icon", "masters", "gold", "silver"];
    const buckets = Object.fromEntries(tiers.map((tier) => [tier, []]));
    for (const player of candidates) {
      const bucket = buckets[cardTier(player)] || buckets.silver;
      bucket.push(player);
    }
    for (const tier of tiers) {
      const list = buckets[tier];
      const local = list.filter((player) => player.has_local_image || hasLocal(player.image));
      const remote = list.filter((player) => !(player.has_local_image || hasLocal(player.image)));
      buckets[tier] = [...shuffle(local, random), ...shuffle(remote, random)];
    }

    const hasUnused = (tier) => {
      const list = buckets[tier];
      while (list.length && used.has(list[0].id)) list.shift();
      return list.length > 0;
    };

    const result = [];
    let iconCount = 0;
    const pickWeighted = (weights) => {
      let available = tiers.filter((tier) => weights[tier] > 0 && hasUnused(tier));
      if (!available.length) available = tiers.filter(hasUnused);
      if (!available.length) return null;
      const tier = available[weightedIndex(available.map((name) => weights[name] || 1), random)];
      const player = buckets[tier].shift();
      if (player && cardTier(player) === "icon") iconCount++;
      return player;
    };

    const first = pickWeighted({ icon: 0.38, masters: 0.62, gold: 0, silver: 0 });
    if (first) {
      used.add(first.id);
      result.push(first);
    }
    while (result.length < 5) {
      const next = pickWeighted({
        icon: iconCount < 2 ? 0.18 : 0,
        masters: 0.34,
        gold: 0.34,
        silver: 0.14,
      });
      if (!next) break;
      used.add(next.id);
      result.push(next);
    }
    return shuffle(result, random);
  }

  const winner = (id) => ({ id, winner: true });
  const loser = (id) => ({ id, winner: false });
  const fixture = (id, title, sides, bestOf = 3) => ({ id, title, sides, bestOf });

  function prioritizeTeams(candidates, random) {
    const tiers = new Map();
    for (const team of candidates) {
      const logoScore = (team.has_local_logo || hasLocal(team.logo)) ? 1 : 0;
      const rosterLocal = team.local_player_images
        ?? team.roster.filter((player) => player.has_local_image || hasLocal(player.image)).length;
      const key = logoScore * 10 + rosterLocal;
      if (!tiers.has(key)) tiers.set(key, []);
      tiers.get(key).push(team);
    }
    return [...tiers.entries()]
      .sort((a, b) => b[0] - a[0])
      .flatMap(([, list]) => shuffle(list, random));
  }

  function create(catalog, draft, userRegion, random = Math.random) {
    const user = {
      id: userId, name: "Your team", region: userRegion, logo: ["/favicon.svg"],
      roster: draft.map((player, index) => ({ ...player, slot: roles[index] })),
    };
    const teams = { [userId]: user };
    const groups = letters.map((name) => ({ name, teams: [], fixtures: [] }));
    const used = new Set();
    for (const region of catalog.regions) {
      const candidates = catalog.teams.filter((team) => team.region === region && team.logo.length
        && team.roster.length === 5 && team.roster.every((player) => player.image.length));
      const chosen = region === userRegion ? [user] : [];
      for (const team of prioritizeTeams(candidates, random)) {
        if (used.has(team.org)) continue;
        used.add(team.org);
        chosen.push(team);
        teams[team.id] = team;
        if (chosen.length === 4) break;
      }
      if (chosen.length !== 4) throw new Error(`Need four distinct entries for ${region}.`);
      shuffle(chosen, random).forEach((team, index) => groups[index].teams.push(team.id));
    }
    for (const group of groups) {
      const [a, b, c, d] = shuffle(group.teams, random);
      const id = group.name;
      group.fixtures = [
        fixture(`${id}1`, "Opening 1", [a, b]),
        fixture(`${id}2`, "Opening 2", [c, d]),
        fixture(`${id}W`, "Winners match", [winner(`${id}1`), winner(`${id}2`)]),
        fixture(`${id}L`, "Elimination match", [loser(`${id}1`), loser(`${id}2`)]),
        fixture(`${id}D`, "Decider", [loser(`${id}W`), winner(`${id}L`)]),
      ];
    }
    const playoffs = [
      fixture("U1", "Upper quarterfinal 1", [winner("AW"), winner("BD")]),
      fixture("U2", "Upper quarterfinal 2", [winner("CW"), winner("DD")]),
      fixture("U3", "Upper quarterfinal 3", [winner("BW"), winner("AD")]),
      fixture("U4", "Upper quarterfinal 4", [winner("DW"), winner("CD")]),
      fixture("U5", "Upper semifinal 1", [winner("U1"), winner("U2")]),
      fixture("U6", "Upper semifinal 2", [winner("U3"), winner("U4")]),
      fixture("L1", "Lower round 1 · Match 1", [loser("U1"), loser("U2")]),
      fixture("L2", "Lower round 1 · Match 2", [loser("U3"), loser("U4")]),
      fixture("U7", "Upper final", [winner("U5"), winner("U6")]),
      fixture("L3", "Lower round 2 · Match 1", [winner("L1"), loser("U6")]),
      fixture("L4", "Lower round 2 · Match 2", [winner("L2"), loser("U5")]),
      fixture("L5", "Lower semifinal", [winner("L3"), winner("L4")]),
      fixture("L6", "Lower final", [winner("L5"), loser("U7")], 5),
      fixture("GF", "Grand final", [winner("U7"), winner("L6")], 5),
    ];
    return { teams, groups, playoffs, results: {} };
  }

  function sidesFor(run, match) {
    return match.sides.map((side) => typeof side === "string" ? side
      : run.results[side.id]?.[side.winner ? "winner" : "loser"]);
  }

  function weightedIndex(weights, random) {
    let draw = random() * sum(weights);
    for (let index = 0; index < weights.length - 1; index++) {
      draw -= weights[index];
      if (draw < 0) return index;
    }
    return weights.length - 1;
  }

  function composition(catalog, map, roster, random) {
    const comps = catalog.comps[map];
    const chosen = comps[weightedIndex(comps.map(({ uses }) => Math.sqrt(uses)), random)];
    const fit = roster.map((player) => chosen.agents.map((agent) => {
      const affinity = player.agents.indexOf(agent);
      const role = player.slot || player.role;
      return (affinity < 0 ? 0 : 8 - affinity)
        + (catalog.agents[agent].role === role ? 4 : 0);
    }));
    let best = [];
    let bestFit = -1;
    const assign = (picks, used, score) => {
      if (picks.length === roster.length) {
        if (score > bestFit) [best, bestFit] = [picks, score];
        return;
      }
      chosen.agents.forEach((agent, index) => {
        if (!(used & (1 << index))) assign([...picks, agent], used | (1 << index), score + fit[picks.length][index]);
      });
    };
    assign([], 0, 0);
    return best;
  }

  function statLines(teams, picks, timeline) {
    const stats = teams.map((team, side) => team.roster.map((player, index) => ({
      player, team: team.id, agent: picks[side][index], kills: 0, deaths: 0, assists: 0,
    })));
    for (const { kills } of timeline) {
      for (const { side, killer, victim, assist } of kills) {
        stats[side][killer].kills++;
        stats[1 - side][victim].deaths++;
        if (assist != null) stats[side][assist].assists++;
      }
    }
    const rounds = timeline.length;
    for (const line of stats.flat()) {
      line.acs = Math.round((line.kills * 235 + line.assists * 48) / rounds);
      line.rating = clamp(0.54 + (line.kills + line.assists * 0.3) / rounds * 0.82
        + (line.kills - line.deaths) / rounds * 0.26, 0.15, 2.4);
    }
    return stats;
  }

  async function playTactical(catalog, run, match, simulate, random = Math.random, onMap) {
    const sides = sidesFor(run, match);
    if (sides.some((side) => !side) || run.results[match.id]) throw new Error("This match is unavailable.");
    const teams = sides.map((id) => run.teams[id]);
    const order = shuffle(catalog.maps, random).slice(0, match.bestOf);
    const maps = [];
    const score = [0, 0];
    for (const name of order) {
      const picks = teams.map((team) => composition(catalog, name, team.roster, random));
      const setup = { name, draft: picks, seed: 1 + Math.floor(random() * 4294967295) };
      const map = await simulate(setup, teams);
      const won = Number(map.rounds[1] > map.rounds[0]);
      score[won]++;
      const stats = statLines(teams, picks, map.timeline);
      const scenes = match.id === "GF" ? (map.replays || []).flatMap((round, index) => {
        if (round.ended.reason !== "defuse") return [];
        return [`Round ${index + 1} · ${teams[round.ended.winner].name} defuses the Spike`];
      }).slice(-3) : [];
      const played = { ...map, stats, setup, scenes };
      maps.push(played);
      const complete = score[won] > match.bestOf / 2 || maps.length === order.length;
      if (onMap) await onMap(played, { sides, order, complete, index: maps.length - 1 });
      if (complete) break;
    }
    const win = Number(score[1] > score[0]);
    return { sides, score, maps, order, winner: sides[win], loser: sides[1 - win] };
  }

  async function advanceTactical(catalog, run, simulate) {
    const groups = run.groups.flatMap((group) => group.fixtures);
    while (!run.results.GF) {
      const phase = groups.every((match) => run.results[match.id]) ? run.playoffs : groups;
      const ready = phase.filter((match) => !run.results[match.id] && sidesFor(run, match).every(Boolean));
      if (!ready.length) throw new Error("The next tournament fixture could not be resolved.");
      const userMatch = ready.find((match) => sidesFor(run, match).includes(userId));
      if (userMatch) return userMatch;
      const [automatic] = ready;
      run.results[automatic.id] = await playTactical(catalog, run, automatic, simulate);
    }
    return null;
  }

  function standings(results) {
    const totals = new Map();
    for (const result of results) {
      for (const map of result.maps) {
        for (const line of map.stats.flat()) {
          const key = `${line.team}:${line.player.id}`;
          if (!totals.has(key)) totals.set(key, {
            player: line.player, team: line.team, maps: 0,
            kills: 0, deaths: 0, assists: 0, acs: 0, rating: 0, agents: {},
          });
          const player = totals.get(key);
          player.maps++;
          for (const metric of ["kills", "deaths", "assists", "acs", "rating"]) player[metric] += line[metric];
          player.agents[line.agent] = (player.agents[line.agent] || 0) + 1;
        }
      }
    }
    return [...totals.values()].map((row) => ({
      ...row, acs: row.acs / row.maps, rating: row.rating / row.maps,
      agents: Object.entries(row.agents).sort((a, b) => b[1] - a[1]),
    })).sort((a, b) => b.rating - a.rating || b.acs - a.acs || b.maps - a.maps);
  }

  function mulberry32(seed) {
    let state = (seed >>> 0) || 1;
    return () => {
      state = (state + 0x6D2B79F5) >>> 0;
      let t = Math.imul(state ^ (state >>> 15), 1 | state);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function teamFastStrength(team) {
    const roster = team?.roster || [];
    if (!roster.length) return 1.0;
    const avgSkill = sum(roster.map((player) => Number(player.skill) || 1.0)) / roster.length;
    const bestIgl = Math.max(...roster.map((player) => Number(player.substats?.IGL ?? 60)));
    const avgStg = sum(roster.map((player) => Number(player.substats?.STG ?? 70))) / roster.length;
    const iglBonus = Math.max(0, (bestIgl - 72) / 100) * 0.06;
    const stgBonus = ((avgStg - 78) / 100) * 0.05;
    return avgSkill + iglBonus + stgBonus;
  }

  function fastSimulateMap(setup, teams) {
    const rng = mulberry32(setup?.seed ?? 1);
    const s0 = teamFastStrength(teams[0]);
    const s1 = teamFastStrength(teams[1]);
    const p0 = clamp(0.5 + (s0 - s1) * 1.15, 0.28, 0.72);
    const killWeights = teams.map((team) => (team.roster || []).map((player) => {
      const skill = Number(player.skill) || 1.0;
      const frg = Number(player.substats?.FRG ?? 75);
      const aim = Number(player.substats?.AIM ?? 75);
      return Math.max(0.25, skill * (0.65 + (frg / 100) * 0.35 + (aim / 100) * 0.25));
    }));
    const assistWeights = teams.map((team) => (team.roster || []).map((player) => {
      const sup = Number(player.substats?.SUP ?? 75);
      return Math.max(0.2, 0.5 + (sup / 100) * 0.9);
    }));
    const rounds = [0, 0];
    const timeline = [];
    const winnerDeathWeights = [0.08, 0.22, 0.32, 0.25, 0.13];

    while (!((rounds[0] >= 13 || rounds[1] >= 13) && Math.abs(rounds[0] - rounds[1]) >= 2) && (rounds[0] + rounds[1]) < 36) {
      const winner = rng() < p0 ? 0 : 1;
      rounds[winner]++;
      const loser = 1 - winner;
      const loserDeaths = rng() < 0.72 ? 5 : 4;
      const winnerDeaths = weightedIndex(winnerDeathWeights, rng);
      const kills = [];

      const loserVictims = shuffle([0, 1, 2, 3, 4], rng).slice(0, loserDeaths);
      const winnerAlive = shuffle([0, 1, 2, 3, 4], rng).slice(0, Math.max(1, 5 - winnerDeaths));
      const winnerSurvivors = new Set(winnerAlive);
      const winnerEliminated = [0, 1, 2, 3, 4].filter((idx) => !winnerSurvivors.has(idx)).slice(0, winnerDeaths);

      const addKills = (killingSide, victimList) => {
        const kWeights = killWeights[killingSide];
        const aWeights = assistWeights[killingSide];
        for (const victim of victimList) {
          const killer = weightedIndex(kWeights, rng);
          let assist = null;
          if (rng() < 0.48) {
            const candidateWeights = aWeights.map((w, idx) => (idx === killer ? 0 : w));
            if (sum(candidateWeights) > 0) assist = weightedIndex(candidateWeights, rng);
          }
          kills.push({ side: killingSide, killer, victim, assist });
        }
      };
      addKills(winner, loserVictims);
      addKills(loser, winnerEliminated);
      timeline.push({ kills });
    }
    return { name: setup.name, rounds, timeline, fast: true };
  }

  return { roles, userId, offers, create, sidesFor, playTactical, advanceTactical, fastSimulateMap, standings };
})();
