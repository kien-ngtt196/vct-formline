// Learn one linear action policy per lineup slot by mutating and evaluating
// it in the same 2D combat engine used in the browser.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { createHash } = require('node:crypto');

const root = path.resolve(__dirname, '..');
const context = vm.createContext({});
for (const file of ['simulator-tactics.js', 'assets/simulator-ability-catalog.js',
  'assets/simulator-ability-geometry.js', 'assets/simulator-smokes.js', 'assets/skirmish-policy.js',
  'assets/simulator-movement.js', 'assets/simulator-utility.js', 'assets/simulator-skirmish.js']) {
  vm.runInContext(fs.readFileSync(path.join(root, 'src/web/static', file), 'utf8'), context);
}
const { simulator, movement, policy, layouts, geometry } = vm.runInContext(
  '({ simulator: SkirmishSim, movement: ChampionsMovement, policy: SkirmishPolicy, layouts: ChampionsTactics.layouts, geometry: ChampionsAbilityGeometry })', context);
const name = process.argv[4] ?? 'Sunset';
if (!simulator.maps.includes(name)) throw new Error('Unknown map: ' + name);
if (!Number.isFinite(geometry.scaleFor(name))) throw new Error('Missing radar scale: ' + name);
const { teams, defensePlans } = simulator;
const attackPlans = simulator.attackPlans(name);
const sites = Object.keys(layouts[name].sites);
const mask = JSON.parse(fs.readFileSync(0, 'utf8'));
if (mask.length !== 10000) throw new Error('Expected a 100 × 100 radar mask.');
const terrain = movement.terrain(mask, name);
const sweeps = Number(process.argv[2] ?? 3);
const seed = Number(process.argv[3] ?? 4512);
if (!Number.isInteger(sweeps) || sweeps < 1 || !Number.isInteger(seed) || seed < 1) {
  throw new Error('Usage: python tools/train_skirmish.py [sweeps] [positive seed]');
}
const random = simulator.seeded(seed);
const perturb = (amount) => (random() * 2 - 1) * amount;
const rounded = (value) => Math.round(value * 10000) / 10000;
const models = teams.map(({ roster }) => roster.map(() => policy.actions.map((_, action) =>
  policy.features.map((_, feature) => rounded((feature === 0 ? [-.25, .25, -.13][action] : 0) + perturb(.07))))));
const counts = teams.map(({ roster }) => roster.map(() => ({ trials: 0, accepted: 0 })));
let episodes = 0;

async function rollout(models, seed, attack, site, tactics) {
  episodes++;
  return simulator.play({ name, terrain, seed, tactics,
    scenario: { site, attack }, policyBundle: { version: policy.version, id: 'training', models, training: { map: name } } });
}

async function objective(side, slot, samples) {
  let total = 0;
  for (const { seed, attack, site } of samples) {
    const match = await rollout(models, seed, attack, site);
    const result = match.replays[0];
    const eliminated = result.kills.filter((kill) => kill.side === side).length;
    const lost = result.kills.length - eliminated;
    const player = match.stats[side][slot];
    total += Number(result.ended.winner === side) + (eliminated - lost) * .025
      + (player.kills - player.deaths) * .01;
  }
  return total / samples.length;
}

async function compareTactics() {
  const results = {};
  for (const site of sites) {
    const attack = Object.fromEntries(attackPlans.map((plan) => [plan, { wins: 0, rounds: 0, plants: 0 }]));
    const defense = Object.fromEntries(defensePlans.map((plan) => [plan, { wins: 0, rounds: 0 }]));
    for (const attackPlan of attackPlans) for (const defensePlan of defensePlans) {
      for (let trial = 0; trial < 12; trial++) {
        const side = trial % 2;
        const match = await rollout(models, 930001 + trial, side, site, { attack: attackPlan, defense: defensePlan });
        const replay = match.replays[0];
        attack[attackPlan].rounds++;
        defense[defensePlan].rounds++;
        if (replay.planted) attack[attackPlan].plants++;
        if (replay.ended.winner === side) attack[attackPlan].wins++;
        else defense[defensePlan].wins++;
      }
    }
    results[site] = { attack, defense };
    process.stderr.write(`${name} ${site}: ${attackPlans.length * defensePlans.length * 12} tactic comparison rounds complete.\n`);
  }
  return results;
}

async function train() {
  for (let sweep = 0; sweep < sweeps; sweep++) {
    const samples = Array.from({ length: sites.length * 4 }, (_, i) => ({
      seed: 12701 + sweep * 73 + i, attack: i % 2, site: sites[Math.floor(i / 2) % sites.length],
    }));
    for (let slot = 0; slot < 10; slot++) {
      const side = slot % 2;
      const index = Math.floor(slot / 2);
      let best = models[side][index];
      let score = await objective(side, index, samples);
      for (let attempt = 0; attempt < 3; attempt++) {
        models[side][index] = best.map((row) => row.map((value) =>
          rounded(Math.max(-2, Math.min(2, value + perturb(.47 / Math.sqrt(sweep + 1)))))));
        const candidate = await objective(side, index, samples);
        counts[side][index].trials++;
        if (candidate > score + 1e-9) {
          best = models[side][index];
          score = candidate;
          counts[side][index].accepted++;
        }
      }
      models[side][index] = best;
    }
    process.stderr.write(`${name}: Sweep ${sweep + 1}/${sweeps} complete (${episodes} training rounds).\n`);
  }
  const trainingEpisodes = episodes;
  const tactics = await compareTactics();
  const hash = createHash('sha256').update(JSON.stringify(models)).digest('hex').slice(0, 12);
  const slug = name.toLowerCase();
  const bundle = { version: policy.version, id: `${slug}-gunplay-${hash}`, models,
    training: { map: name, sites, seed, sweeps, episodes: trainingEpisodes, counts, tactics } };
  policy.load(bundle);
  const filename = name === 'Sunset' ? 'skirmish-weights.json' : `skirmish-weights-${slug}.json`;
  const target = path.join(root, 'src/web/static/assets', filename);
  fs.writeFileSync(target, JSON.stringify(bundle) + '\n');
  console.log(`${name}: saved ${bundle.id} (${trainingEpisodes} training, ${episodes - trainingEpisodes} tactic comparison rounds).`);
}

async function trainUtility() {
  const filename = name === 'Sunset' ? 'skirmish-weights.json' : `skirmish-weights-${name.toLowerCase()}.json`;
  const target = path.join(root, 'src/web/static/assets', filename);
  const bundle = JSON.parse(fs.readFileSync(target, 'utf8'));
  const agentCatalog = JSON.parse(fs.readFileSync(path.join(root, 'vct_images/agents/catalog.json'), 'utf8'));
  const roles = ['Duelist', 'Initiator', 'Controller', 'Sentinel', 'Initiator'];
  async function evaluate(timing, preference, side, start) {
    let wins = 0, casts = 0, rounds = 0, enemiesBlinded = 0, alliesBlinded = 0, enemiesInScan = 0, blockedMovementTicks = 0;
    for (const site of sites) for (let i = 0; i < sweeps * 8; i++) {
      const rng = simulator.seeded(start + i * 997);
      const draft = teams.map(() => {
        const picks = [];
        for (const role of roles) {
          const pool = Object.keys(agentCatalog).filter(key => agentCatalog[key].role === role && !picks.includes(key));
          picks.push(pool[Math.floor(rng() * pool.length)]);
        }
        return picks;
      });
      const attack = i % 2;
      const match = await simulator.play({name, terrain, agentCatalog, draft, seed: start + i,
        scenario: {site, attack}, policyBundle: {...bundle, utilityTiming: timing, castPreference: preference}});
      const replay = match.replays[0];
      wins += Number(replay.ended.winner === (side === 'attack' ? attack : 1 - attack));
      for (const cast of replay.events) {
        if (cast.side !== (side === 'attack' ? attack : 1 - attack)) continue;
        enemiesBlinded += cast.enemiesBlinded || 0;
        enemiesInScan += cast.enemiesInScan || 0;
        blockedMovementTicks += cast.blockedMovementTicks || 0;
        alliesBlinded += cast.alliesBlinded || 0;
      }
      casts += replay.events.filter(event => !event.setup).length;
      rounds++;
    }
    return {wins, rounds, casts, enemiesBlinded, alliesBlinded, enemiesInScan, blockedMovementTicks};
  }
  function better(best, candidate) {
    if (candidate.wins !== best.wins) return candidate.wins > best.wins ? candidate : best;
    const impact = row => row.enemiesBlinded - row.alliesBlinded + row.enemiesInScan + row.blockedMovementTicks / 48;
    return impact(candidate) > impact(best) ? candidate : best;
  }
  const timing = {attack: 0, defense: 0};
  const preference = {attack: "playbook", defense: "playbook"};
  const evaluation = {};
  for (const side of ['attack', 'defense']) {
    const trials = [];
    for (const shift of [0, -.08, .08]) {
      trials.push({shift, ...await evaluate({...timing, [side]: shift}, preference, side, seed)});
    }
    timing[side] = trials.reduce(better).shift;
    const choices = [];
    for (const choice of ["playbook", "role", "nearby", "entry edge", "connector"]) {
      choices.push({choice, ...await evaluate(timing, {...preference, [side]: choice}, side, seed)});
    }
    preference[side] = choices.reduce(better).choice;
    evaluation[side] = {trials, choices};
  }
  for (const side of ['attack','defense']) {
    evaluation[side].baseline = await evaluate({attack:0,defense:0}, {}, side, seed + 90001);
    evaluation[side].heldOut = await evaluate(timing, preference, side, seed + 90001);
  }
  bundle.utilityTiming = timing;
  bundle.castPreference = preference;
  bundle.training.utility = {seed, evaluation};
  fs.writeFileSync(target, JSON.stringify(bundle) + '\n');
  console.log(name, timing);
}

async function trainSmokes() {
  const filename = name === 'Sunset' ? 'skirmish-weights.json' : `skirmish-weights-${name.toLowerCase()}.json`;
  const target = path.join(root, 'src/web/static/assets', filename);
  const bundle = JSON.parse(fs.readFileSync(target, 'utf8'));
  const agentCatalog = JSON.parse(fs.readFileSync(path.join(root, 'vct_images/agents/catalog.json'), 'utf8'));
  const situations = {
    execute: ['Rush', 'Default', 'Slow execute'],
    fake: ['Fake'],
    split: ['Split'],
    defense: ['Rush', 'Split', 'Default'],
    retake: ['Rush', 'Split', 'Default'],
  };
  const controllers = ['omen', 'brimstone', 'clove', 'astra'];
  const smokePolicy = {};
  const results = {};
  for (const site of sites) {
    smokePolicy[site] = {};
    results[site] = {};
    for (const [situation, plans] of Object.entries(situations)) {
      const defending = ['defense', 'retake'].includes(situation);
      async function compare(style, start) {
        let wins = 0, plants = 0, smokes = 0, plantedRounds = 0;
        const trials = sweeps * 6;
        for (let i = 0; i < trials; i++) {
          const attack = i % 2;
          const draft = [
            ['jett', 'sova', 'cypher', controllers[i % 4], 'breach'],
            ['raze', 'fade', 'killjoy', controllers[(i + 1) % 4], 'skye'],
          ];
          const match = await simulator.play({name, terrain, agentCatalog, draft, seed: start + i * 31,
            scenario: {site, attack}, tactics: {attack: plans[i % plans.length],
              defense: ['Hold', 'Delay', 'Crossfire'][Math.floor(i / 2) % 3]},
            policyBundle: {...bundle, smokePolicy: {[site]: {[situation]: style}}}});
          const round = match.replays[0];
          if (situation === 'retake' && !round.planted) continue;
          plantedRounds += Number(round.planted);
          wins += Number(round.ended.winner === (defending ? 1 - attack : attack));
          plants += Number(round.planted);
          smokes += round.events.filter(event => event.side === (defending ? 1 - attack : attack) && event.smokeTiming
            && (situation !== 'retake' || event.phase === 3)).length;
        }
        return {wins, rounds: situation === 'retake' ? plantedRounds : trials, plants, smokes};
      }
      const trials = {};
      const styles = situation === 'retake' ? ['baseline', 'early'] : ['baseline', 'early', 'alternate'];
      for (const style of styles) trials[style] = await compare(style, seed);
      const candidate = styles.reduce((best, style) => trials[style].wins > trials[best].wins ? style : best);
      const baseline = await compare('baseline', seed + 90001);
      const heldOut = candidate === 'baseline' ? baseline : await compare(candidate, seed + 90001);
      const adopted = candidate !== 'baseline' && heldOut.wins > baseline.wins && heldOut.rounds >= 4;
      if (adopted) smokePolicy[site][situation] = candidate;
      results[site][situation] = {trials, candidate, baseline, heldOut, adopted};
    }
    console.log(`${name} ${site} complete`);
  }
  bundle.smokePolicy = smokePolicy;
  bundle.training.smokes = {seed, trialsPerVariant: sweeps * 6, results};
  fs.writeFileSync(target, JSON.stringify(bundle) + '\n');
}

const mode = process.argv[5];
(mode === 'smokes' ? trainSmokes() : mode === 'utility' ? trainUtility() : train()).catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
