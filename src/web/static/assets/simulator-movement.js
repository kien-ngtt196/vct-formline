const ChampionsMovement = (() => {
  const size = 100;
  const steps = 48;
  const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const same = (a, b) => a[0] === b[0] && a[1] === b[1];
  const join = (a, b) => !b.length ? a : same(a.at(-1), b[0]) ? [...a, ...b.slice(1)]
    : distance(a.at(-1), b[0]) <= 2 ? [...a, ...b] : a;

  function terrain(mask, map) {
    const index = (x, y) => y * size + x;
    const point = (cell) => [cell % size, Math.floor(cell / size)];
    const neighbors = (cell) => [cell - size, cell + size,
      cell % size ? cell - 1 : -1, cell % size < size - 1 ? cell + 1 : -1];
    const cover = map ? ChampionsTactics.mapCover[map] || [] : [];
    const insideCover = ([x, y]) => cover.some((vertices) => {
      let inside = false;
      for (let i = 0; i < vertices.length; i++) {
        const [ax, ay] = vertices[i];
        const [bx, by] = vertices[(i + 1) % vertices.length];
        if ((ay > y) !== (by > y) && x < ax + (bx - ax) * (y - ay) / (by - ay)) inside = !inside;
      }
      return inside;
    });
    const playable = cover.length ? Uint8Array.from(mask, (walkable, cell) => walkable && !insideCover(point(cell))) : mask;
    // Keep the largest connected playable area. Isolated outlines and decorative pixels are excluded.
    const visited = new Uint8Array(mask.length);
    let main = [];
    for (let cell = 0; cell < mask.length; cell++) {
      if (!playable[cell] || visited[cell]) continue;
      const component = [cell];
      visited[cell] = 1;
      for (let head = 0; head < component.length; head++) {
        for (const next of neighbors(component[head])) {
          if (!playable[next] || visited[next]) continue;
          visited[next] = 1;
          component.push(next);
        }
      }
      if (component.length > main.length) main = component;
    }
    const field = new Uint8Array(mask.length);
    for (const cell of main) field[cell] = 1;
    const buyZones = new Map();
    const buyBarriers = map ? ChampionsTactics.buyBarriers[map] : null;
    const snapped = new Map();
    function nearest(at, zone = "") {
      const region = buyZones.get(zone);
      const allowed = region?.field || field;
      const key = `${zone}:${at.join(",")}`;
      if (snapped.has(key)) return snapped.get(key);
      const [x, y] = at;
      const column = Math.round(x);
      const row = Math.round(y);
      const closest = index(column, row);
      if (column >= 0 && row >= 0 && column < size && row < size && allowed[closest]) return closest;
      let cell = -1;
      let best = Infinity;
      for (const candidate of region?.cells || main) {
        const d = (candidate % size - x) ** 2 + (Math.floor(candidate / size) - y) ** 2;
        if (d < best) { best = d; cell = candidate; }
      }
      snapped.set(key, cell);
      return cell;
    }

    if (buyBarriers && main.length) {
      const { attack, defense } = buyBarriers;
      const barriers = [...attack, ...defense];
      const touches = ([x, y], [x1, y1, x2, y2], margin = .85) => {
        const dx = x2 - x1, dy = y2 - y1;
        const t = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy)));
        return Math.hypot(x - x1 - t * dx, y - y1 - t * dy) <= margin;
      };
      const layout = ChampionsTactics.layouts[map];
      const zones = layout.attackAlt ? ["attack", "defense", "attackAlt"] : ["attack", "defense"];
      const starts = zones.map((zone) => nearest(layout[zone]));
      function region(start, allowed, radius = Infinity) {
        const reachable = new Uint8Array(field.length);
        const distances = new Int16Array(field.length).fill(-1);
        const cells = [start];
        reachable[start] = 1;
        distances[start] = 0;
        for (let head = 0; head < cells.length; head++) {
          const cell = cells[head];
          if (distances[cell] >= radius) continue;
          for (const next of neighbors(cell)) {
            if (!allowed[next] || reachable[next]) continue;
            reachable[next] = 1;
            distances[next] = distances[cell] + 1;
            cells.push(next);
          }
        }
        return { field: reachable, cells, distances };
      }
      let regions;
      const leaks = () => regions.some((result, side) => starts.some((start, foe) =>
        (side === 1) !== (foe === 1) && result.field[start]));
      for (const margin of [.85, 1.35, 1.85]) {
        const buyField = Uint8Array.from(field, (walkable, cell) =>
          walkable && !barriers.some((line) => touches(point(cell), line, margin)));
        regions = starts.map((start) => region(start, buyField));
        if (!leaks()) break;
      }
      if (leaks()) {
        // The authored line can end in open floor on the simplified radar.
        // Use the route distance to the nearest own gate as the spawn limit.
        const routes = starts.map((start) => region(start, field));
        for (const [side, zone] of zones.entries()) {
          const route = routes[side];
          const gates = side === 1 ? defense : attack;
          const gate = route.cells.find((cell) => gates.some((line) => touches(point(cell), line)));
          const enemyDistances = starts.filter((_, foe) => (side === 1) !== (foe === 1))
            .map((start) => route.distances[start]);
          const cap = Math.floor((Math.min(...enemyDistances) - 2) / 2);
          const radius = Math.max(0, Math.min(cap, gate == null ? cap : route.distances[gate] - 1));
          const result = region(starts[side], field, radius);
          buyZones.set(zone, result);
        }
      } else {
        zones.forEach((zone, side) => buyZones.set(zone, regions[side]));
      }
    }

    const inGrid = ([x, y], allowed = field) => {
      const column = Math.round(x);
      const row = Math.round(y);
      return Boolean(column >= 0 && row >= 0 && column < size && row < size && allowed[index(column, row)]);
    };
    const clearIn = (a, b, allowed = field, density = 2) => {
      const ax = a[0], ay = a[1];
      const dx = b[0] - ax, dy = b[1] - ay;
      const intervals = Math.ceil(Math.hypot(dx, dy) * density);
      for (let i = 1; i <= intervals; i++) {
        const t = i / intervals;
        const col = Math.round(ax + dx * t);
        const row = Math.round(ay + dy * t);
        if (col < 0 || row < 0 || col >= size || row >= size || !allowed[row * size + col]) return false;
      }
      return true;
    };
    const contains = (at) => inGrid(at, field);
    const clear = (a, b) => clearIn(a, b, field, 2);

    const cache = new Map();
    const dirs = [
      [-1, 0, 10], [1, 0, 10], [0, -1, 10], [0, 1, 10],
      [-1, -1, 14], [1, -1, 14], [-1, 1, 14], [1, 1, 14],
    ];
    const astarDist = new Int32Array(field.length);
    const astarPrev = new Int16Array(field.length);
    const seenStamp = new Int32Array(field.length);
    const closedStamp = new Int32Array(field.length);
    const heapF = new Int32Array(field.length);
    const heapCell = new Int16Array(field.length);
    let searchId = 0;

    function navigate(from, to, zone = "") {
      if (!buyZones.has(zone)) zone = "";
      const allowed = buyZones.get(zone)?.field || field;
      const start = nearest(from, zone);
      const end = nearest(to, zone);
      if (start < 0 || end < 0) return [];
      const key = `${zone}:${start * field.length + end}`;
      if (cache.has(key)) return cache.get(key);

      if (start === end) {
        const single = [point(start)];
        cache.set(key, single);
        return single;
      }

      // 8-way A* avoiding diagonal corner cutting, followed by integer-grid string-pulling.
      const id = ++searchId;
      const ex = end % size, ey = Math.floor(end / size);
      const octile = (cell) => {
        const dx = Math.abs(cell % size - ex);
        const dy = Math.abs(Math.floor(cell / size) - ey);
        return 10 * (dx > dy ? dx : dy) + 4 * (dx < dy ? dx : dy);
      };
      seenStamp[start] = id;
      astarDist[start] = 0;
      astarPrev[start] = start;
      let heapSize = 1;
      heapF[0] = octile(start);
      heapCell[0] = start;

      while (heapSize > 0) {
        const cell = heapCell[0];
        heapSize--;
        if (heapSize > 0) {
          const lastF = heapF[heapSize];
          const lastC = heapCell[heapSize];
          let idx = 0;
          while (true) {
            let best = idx;
            const l = idx * 2 + 1, r = l + 1;
            if (l < heapSize && heapF[l] < (best === idx ? lastF : heapF[best])) best = l;
            if (r < heapSize && heapF[r] < (best === idx ? lastF : heapF[best])) best = r;
            if (best === idx) break;
            heapF[idx] = heapF[best];
            heapCell[idx] = heapCell[best];
            idx = best;
          }
          heapF[idx] = lastF;
          heapCell[idx] = lastC;
        }
        if (closedStamp[cell] === id) continue;
        closedStamp[cell] = id;
        if (cell === end) break;
        const cost = astarDist[cell];
        const cx = cell % size, cy = Math.floor(cell / size);
        for (let d = 0; d < 8; d++) {
          const dir = dirs[d];
          const nx = cx + dir[0], ny = cy + dir[1];
          if (nx < 0 || ny < 0 || nx >= size || ny >= size) continue;
          const next = ny * size + nx;
          if (!allowed[next] || closedStamp[next] === id) continue;
          if (dir[0] && dir[1] && (!allowed[cy * size + (cx + dir[0])] || !allowed[(cy + dir[1]) * size + cx])) continue;
          const nextCost = cost + dir[2];
          if (seenStamp[next] !== id || nextCost < astarDist[next]) {
            seenStamp[next] = id;
            astarDist[next] = nextCost;
            astarPrev[next] = cell;
            const f = nextCost + octile(next);
            let idx = heapSize++;
            while (idx > 0) {
              const parent = (idx - 1) >> 1;
              if (heapF[parent] <= f) break;
              heapF[idx] = heapF[parent];
              heapCell[idx] = heapCell[parent];
              idx = parent;
            }
            heapF[idx] = f;
            heapCell[idx] = next;
          }
        }
      }

      let path = [point(start)];
      if (closedStamp[end] === id || seenStamp[end] === id) {
        const raw = [];
        for (let cell = end; cell !== start; cell = astarPrev[cell]) raw.push(point(cell));
        raw.push(point(start));
        raw.reverse();
        const smoothed = [raw[0]];
        let anchorIdx = 0;
        while (anchorIdx < raw.length - 1) {
          let farthest = anchorIdx + 1;
          for (let probe = raw.length - 1; probe > anchorIdx + 1; probe--) {
            if (clearIn(raw[anchorIdx], raw[probe], allowed, 4)) {
              farthest = probe;
              break;
            }
          }
          const a = raw[anchorIdx], b = raw[farthest];
          const stepsCount = Math.max(1, Math.ceil(distance(a, b)));
          const seg = [];
          let segOk = true;
          for (let k = 1; k <= stepsCount; k++) {
            const pt = k === stepsCount ? b : [
              Math.round(a[0] + (b[0] - a[0]) * k / stepsCount),
              Math.round(a[1] + (b[1] - a[1]) * k / stepsCount),
            ];
            const prevPt = seg.length ? seg.at(-1) : smoothed.at(-1);
            if (!inGrid(pt, allowed) || !clearIn(prevPt, pt, allowed, 2)) {
              segOk = false;
              break;
            }
            if (!same(prevPt, pt)) seg.push(pt);
          }
          if (segOk) {
            smoothed.push(...seg);
            anchorIdx = farthest;
          } else {
            smoothed.push(raw[anchorIdx + 1]);
            anchorIdx++;
          }
        }
        if (!same(smoothed.at(-1), raw.at(-1))) smoothed.push(raw.at(-1));
        path = smoothed;
      }
      cache.set(key, path);
      return path;
    }

    function setup(name, origin, toward, count) {
      const nearby = [];
      for (let y = origin[1] - 3; y <= origin[1] + 3; y++) {
        for (let x = origin[0] - 3; x <= origin[0] + 3; x++) {
          const cell = [x, y];
          if (contains(cell) && distance(origin, cell) <= 3 && clear(origin, cell)) nearby.push(cell);
        }
      }
      const crossesChoke = (cell) => [[1, 0], [0, 1]].some(([dx, dy]) => [-1, 1].every((side) =>
        [1, 2, 3, 4, 5].some((step) => !contains([cell[0] + dx * side * step, cell[1] + dy * side * step]))));
      const candidates = name === "Trapwire" ? nearby.filter(crossesChoke) : nearby;
      candidates.sort((a, b) => distance(a, toward) - distance(b, toward));
      return candidates[Math.min(count * 3, candidates.length - 1)] || null;
    }
    return { navigate, clear, contains, setup, buyBarriers,
      snap: (at) => { const cell = nearest(at); return cell < 0 ? null : point(cell); }, ready: main.length > 0 };
  }

  const openTerrain = {
    navigate: (a, b) => {
      const length = Math.ceil(distance(a, b));
      return Array.from({ length: length + 1 }, (_, i) => a.map((v, axis) =>
        v + (b[axis] - v) * i / Math.max(1, length)));
    },
    clear: () => true, contains: () => true, snap: (point) => point, setup: (_, point) => point,
  };

  function coversXY(area, px, py, margin = 0) {
    const x = px - area.center[0];
    const y = py - area.center[1];
    if (area.shape === "circle") return Math.hypot(x, y) <= area.radius + margin;
    const c = Math.cos(area.angle);
    const s = Math.sin(area.angle);
    return Math.abs(x * c + y * s) <= area.length / 2 + margin
      && Math.abs(-x * s + y * c) <= (area.width || 1) / 2 + margin;
  }

  function covers(area, point, margin = 0) {
    return coversXY(area, point[0], point[1], margin);
  }

  function shotIsClear(board, from, to, screens, maxRange) {
    const fx = from[0], fy = from[1];
    const dx = to[0] - fx, dy = to[1] - fy;
    const gap = Math.hypot(dx, dy);
    if (gap > maxRange || !board.clear(from, to)) return false;
    if (!screens.length) return true;
    const samples = Math.max(1, Math.ceil(gap * 4));
    for (let index = 0; index <= samples; index++) {
      const t = index / samples;
      const px = fx + dx * t, py = fy + dy * t;
      for (let s = 0; s < screens.length; s++) {
        if (coversXY(screens[s], px, py)) return false;
      }
    }
    return true;
  }

  const travelTime = ({ hold, delivery, kind }) => hold || (kind === "flash" ? .04 : delivery === "guided" ? .23 : .16);
  const arrivalTime = (event) => ["travel", "guided"].includes(event.delivery)
    ? Math.min(.98, event.time + travelTime(event)) : event.time;
  const visionRange = 35;
  const sightHalfAngle = Math.PI / 6;
  const angleTo = (from, to) => Math.atan2(to[1] - from[1], to[0] - from[0]);
  const angleDifference = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

  function inSightCone(from, to, facing) {
    return distance(from, to) === 0 || Math.abs(angleDifference(angleTo(from, to), facing)) <= sightHalfAngle + 1e-9;
  }

  function create(map, round, roles, board, offset, resolveContact) {
    const scale = ChampionsAbilityGeometry.scaleFor(map);
    const tracks = [[], []];
    const frames = [];
    const vision = [];
    const blindUntil = tracks.map(() => Array(5).fill(-Infinity));
    const disruptedUntil = tracks.map(() => Array(5).fill(-Infinity));
    const scannedUntil = tracks.map(() => Array(5).fill(-Infinity));
    const flashed = new Set();
    const scannedEvents = new Set();
    const intel = [[], []];
    const recentKills = [];
    let phase = -1;
    let tick = 0;
    let stopped = 0;
    const stoppedByPhase = [];

    const dead = (side, index, phase, time) => round.kills.some((kill) =>
      kill.side !== side && kill.victim === index && (kill.phase < phase || (kill.phase === phase && kill.time <= time)));
    const position = (track) => track.cells[track.cursor];
    const attackRoles = roles[round.attack];
    const layout = ChampionsTactics.layouts[map];
    const lane = ChampionsTactics.lanesFor(map, round.site);
    const omnidirectionalFlashes = new Set(["Leer", "Dizzy", "Paranoia"]);

    function reportIntel(side, point, until, kind = "sight", enemySlot = null) {
      if (!point) return;
      const list = intel[side];
      const existing = enemySlot != null
        ? list.find((item) => item.enemySlot === enemySlot && item.kind === kind)
        : null;
      if (existing) {
        existing.point = point;
        existing.until = Math.max(existing.until, until);
      } else {
        list.push({ point, until, kind, enemySlot });
      }
    }

    function latestThreatNear(side, point, radius, atSeconds = Infinity) {
      let best = null;
      for (const item of intel[side]) {
        if (atSeconds !== Infinity && item.until < atSeconds) continue;
        if (distance(item.point, point) <= radius && (!best || item.until > best.until)) {
          best = item;
        }
      }
      return best?.point || null;
    }

    function hasSiteConfirm(side, sitePoint, radius, atSeconds, activeEvents = []) {
      const seenSlots = new Set();
      for (const item of intel[side]) {
        if (item.until >= atSeconds && distance(item.point, sitePoint) <= radius) {
          seenSlots.add(item.enemySlot ?? item.point.join(","));
        }
      }
      if (seenSlots.size >= 2) return true;
      if (recentKills.some((k) => distance(k.impact, sitePoint) <= radius || distance(k.origin, sitePoint) <= radius)) {
        return true;
      }
      const enemySmokes = activeEvents.filter((ev) => ev.side !== side && ["smoke", "wall"].includes(ev.kind)
        && distance(ev.landing, sitePoint) <= radius);
      return enemySmokes.length >= 2;
    }

    function start(next) {
      phase = next;
      tick = 0;
      stopped = 0;
      const onDecoyOrSplit = (index) => (round.plan === "Fake" || round.plan === "Split")
        && attackRoles.split.includes(index);
      const planter = phase === 2 && (
        [attackRoles.support, 3, 4, attackRoles.lead, 0, 1, 2]
          .find((index) => !dead(round.attack, index, 2, 0) && index !== attackRoles.lurk && !onDecoyOrSplit(index))
        ?? [attackRoles.support, 3, 4, attackRoles.lead, 0, 1, 2]
          .find((index) => !dead(round.attack, index, 2, 0) && index !== attackRoles.lurk)
        ?? [0, 1, 2, 3, 4].find((index) => !dead(round.attack, index, 2, 0))
      );
      const defense = 1 - round.attack;
      const defuser = phase === 3 && round.planted && (round.skirmish || round.winner === defense)
        && [roles[defense].lead, roles[defense].support, 0, 1, 2, 3, 4]
          .find((index) => !dead(defense, index, 3, 0));

      for (const [side, team] of tracks.entries()) {
        for (let index = 0; index < 5; index++) {
          const route = ChampionsTactics.movement(map, round, side, index, roles[side]);
          const from = phase ? position(team[index]) : offset(route.spawn, index);
          const planting = phase === 2 && round.planted && side === round.attack && index === planter;
          const defusing = phase === 3 && side === defense && index === defuser;
          const noContact = round.skirmish && phase === 2 && side === defense && !round.kills.length;
          const holdOffSite = noContact && index !== roles[side].lead && index !== roles[side].support
            && index % Object.keys(layout.sites).length
              !== Object.keys(layout.sites).indexOf(round.site);
          const to = holdOffSite ? from : planting || defusing ? ChampionsTactics.spikePosition(lane, round)
            : offset(route.points[phase], index);
          const via = phase === 2 && route.via && offset(route.via, index);
          const buySide = phase === 0 ? (side === round.attack ? route.buyZone || "attack" : "defense") : "";
          let cells = via ? join(board.navigate(from, via), board.navigate(via, to)) : board.navigate(from, to, buySide);
          if (phase === 4 || round.ended || (phase && dead(side, index, phase, 0))) cells = [from];
          const nextCell = cells.length > 1 ? cells[Math.min(cells.length - 1, 4)] : from;
          const facing = distance(from, nextCell) ? Math.atan2(nextCell[1] - from[1], nextCell[0] - from[0])
            : team[index]?.facing ?? (side === round.attack ? 0 : Math.PI);
          team[index] = { cells, cursor: 0, carry: 0, samples: [0], headings: [facing], facing, routeFacing: facing, held: false,
            heldTicks: 0, holdOffSite, planting, defusing,
            decisions: round.skirmish?.recordDecisions ? [{ intent: null, state: "Phase start" }] : null };
        }
      }
      frames[phase] = tracks.map((team) => team.slice());
      const previous = vision[phase - 1]?.at(-1);
      vision[phase] = [previous || { screens: [], blinded: tracks.map(() => Array(5).fill(false)) }];
    }

    function activeEffects(events, time) {
      const seconds = ChampionsSmokes.now(round, phase, time);
      return events.flatMap((event) => {
        if (event.phase === 0 || event.phase > phase || !["smoke", "wall", "flash", "disrupt", "denial", "barrier", "ultimate"].includes(event.kind)) return [];
        if (event.smokeTiming) {
          if (seconds < event.smokeTiming.starts || seconds >= event.smokeTiming.ends) return [];
        } else {
          const arrives = arrivalTime(event);
          const persists = ["smoke", "wall", "barrier"].includes(event.kind);
          const lingeringDenial = event.kind === "denial";
          if (event.phase !== phase) {
            if (!persists || event.phase !== phase - 1 || event.time < .7 || time > .18) return [];
          } else if (time < arrives || (!persists && !lingeringDenial && time > arrives + .15)
            || (lingeringDenial && time > arrives + .26)) return [];
        }
        const area = ChampionsAbilityGeometry.footprint(map, event.name, event.origin, event.landing)
          || { shape: "circle", center: event.landing, radius: 3 * scale };
        return [{ ...event, cast: event, area }];
      });
    }

    function policyInputs(side, index, time, living, positions, screens) {
      const origin = positions[side][index];
      const track = tracks[side][index];
      const nearby = positions[side].some((point, ally) => ally !== index && living[side][ally]
        && distance(origin, point) <= 12 * scale && board.clear(origin, point));
      const contact = positions[1 - side].some((point, enemy) =>
        living[1 - side][enemy] && inSightCone(origin, point, track.facing)
        && shotIsClear(board, origin, point, screens, visionRange * scale));
      return [1, +(side === round.attack), +(phase === 1), +(phase === 2), +(phase === 3),
        time, +nearby, +contact,
        Math.min(1, (track.cells.length - 1 - track.cursor) / (35 * scale))];
    }

    function chooseFacing(side, index, track, here, moved, living, current, screens, seconds, isClearPair) {
      const enemy = 1 - side;
      let targetAngle = null;
      let maxTurn = sightHalfAngle * .9;

      // 1. Immediate visible enemy in sight cone
      let bestVisibleDist = Infinity;
      for (let slot = 0; slot < 5; slot++) {
        if (!living[enemy][slot]) continue;
        const pt = current[enemy][slot];
        const gap = distance(here, pt);
        if (gap < bestVisibleDist && inSightCone(here, pt, track.facing) && isClearPair(side, index, slot)) {
          bestVisibleDist = gap;
          targetAngle = angleTo(here, pt);
          maxTurn = sightHalfAngle * 1.25;
        }
      }

      // 2. Close audio awareness (only when enemy moved nearby)
      if (targetAngle == null) {
        let bestAudioDist = Infinity;
        for (let slot = 0; slot < 5; slot++) {
          if (!living[enemy][slot]) continue;
          const pt = current[enemy][slot];
          const gap = distance(here, pt);
          const enemyMoved = tracks[enemy][slot]?.movedThisTick;
          if (gap <= 5.5 * scale && enemyMoved && gap < bestAudioDist && board.clear(here, pt)) {
            bestAudioDist = gap;
            targetAngle = angleTo(here, pt);
            maxTurn = sightHalfAngle * 1.1;
          }
        }
      }

      // 3. Shared team intel (spotted, scanned, or gunfire)
      if (targetAngle == null) {
        let bestIntelDist = Infinity;
        for (const item of intel[side]) {
          if (item.until < seconds) continue;
          const gap = distance(here, item.point);
          if (gap <= 26 * scale && gap < bestIntelDist && board.clear(here, item.point)) {
            bestIntelDist = gap;
            targetAngle = angleTo(here, item.point);
            maxTurn = sightHalfAngle * .95;
          }
        }
      }

      // 4. Moving: smooth lookahead + slice the pie toward clear danger anchors (throttled to every 2 ticks)
      const spike = ChampionsTactics.spikePosition(lane, round);
      const anchors = [lane.target, lane.back, lane.link, lane.main, layout.mid, spike].filter(Boolean);
      if (targetAngle == null && moved) {
        const aheadIdx = Math.min(track.cells.length - 1, track.cursor + 6);
        const moveAngle = angleTo(here, track.cells[aheadIdx]);
        if (tick % 2 === 0 || track.moveAim == null) {
          let aim = moveAngle;
          let bestAnchorScore = Infinity;
          for (const anchor of anchors) {
            const gap = distance(here, anchor);
            if (gap > 2.5 * scale && gap <= 24 * scale && board.clear(here, anchor)) {
              const ang = angleTo(here, anchor);
              if (Math.abs(angleDifference(ang, moveAngle)) <= Math.PI * .58 && gap < bestAnchorScore) {
                bestAnchorScore = gap;
                aim = gap <= 14 * scale ? ang : moveAngle + angleDifference(ang, moveAngle) * .45;
              }
            }
          }
          track.moveAim = aim;
        }
        targetAngle = track.moveAim;
        maxTurn = sightHalfAngle;
      }

      // 5. Stationary: hold clearest tactical danger angle, or longest open sightline (never stare at a wall)
      if (targetAngle == null) {
        if (track.idleScanAngle != null && tick % 6 !== 0) {
          targetAngle = track.idleScanAngle;
        } else {
          const enemySpawn = layout[side === round.attack ? "defense" : "attack"];
          const objPoint = round.planted ? spike : lane.target;
          const primary = side === round.attack
            ? (round.planted ? [spike, lane.back, lane.link, lane.main] : [lane.back, lane.link, lane.target, lane.main, layout.mid])
            : [lane.main, lane.link, lane.target, layout.mid, lane.back];
          for (const anchor of primary) {
            if (anchor && distance(here, anchor) > 2 * scale && board.clear(here, anchor)) {
              targetAngle = angleTo(here, anchor);
              break;
            }
          }
          if (targetAngle == null) {
            const goalAngle = angleTo(here, objPoint || enemySpawn);
            let bestRayScore = -Infinity;
            for (let ray = 0; ray < 12; ray++) {
              const ang = ray * (Math.PI * 2 / 12);
              let reach = 0;
              for (let step = 1; step <= 14; step++) {
                const sample = [here[0] + Math.cos(ang) * step * scale, here[1] + Math.sin(ang) * step * scale];
                if ((board.contains && !board.contains(sample)) || screens.some((area) => coversXY(area, sample[0], sample[1]))) break;
                reach = step;
              }
              const align = Math.cos(angleDifference(ang, goalAngle));
              const score = reach + align * 3.5;
              if (score > bestRayScore) {
                bestRayScore = score;
                targetAngle = ang;
              }
            }
          }
        }
      }

      if (targetAngle != null) {
        if (!moved) track.idleScanAngle = targetAngle;
        else track.idleScanAngle = null;
        const turn = angleDifference(targetAngle, track.facing);
        const capped = Math.min(maxTurn, sightHalfAngle * .9);
        track.facing += Math.max(-capped, Math.min(capped, turn));
      }
    }

    function advance(events) {
      const time = ++tick / steps;
      if (round.ended) {
        vision[phase].push(vision[phase].at(-1));
        for (const team of tracks) for (const track of team) {
          track.samples.push(track.cursor);
          track.headings.push(track.facing);
          track.decisions?.push({ intent: null, state: "Round ended" });
        }
        return;
      }
      const living = tracks.map((team, side) => team.map((track, index) => !dead(side, index, phase, time)));
      const obstacles = phase ? activeEffects(events, time) : [];
      const current = tracks.map((team) => team.map(position));
      const screens = obstacles.filter(({ kind }) => ["smoke", "wall", "barrier"].includes(kind)).map(({ area }) => area);
      const seconds = ChampionsSmokes.now(round, phase, time);
      for (const side of [0, 1]) {
        intel[side] = intel[side].filter((item) => item.until >= seconds);
      }

      for (const event of events) {
        if (event.phase !== phase || time < arrivalTime(event)) continue;
        if (["Recon Bolt", "Haunt", "ZERO/point", "Owl Drone", "Trailblazer", "Spycam"].includes(event.name)
          && !scannedEvents.has(event)) {
          scannedEvents.add(event);
          const area = ChampionsAbilityGeometry.footprint(map, event.name, event.origin, event.landing)
            || { shape: "circle", center: event.landing, radius: 14 * scale };
          const enemy = 1 - event.side;
          let count = 0;
          current[enemy].forEach((point, slot) => {
            if (living[enemy][slot] && covers(area, point) && board.clear(event.landing, point)) {
              count++;
              scannedUntil[enemy][slot] = Math.max(scannedUntil[enemy][slot], seconds + 4.5);
              reportIntel(event.side, point, seconds + 5.0, "scan", slot);
            }
          });
          if (round.skirmish && ["Recon Bolt", "Haunt"].includes(event.name) && event.enemiesInScan == null) {
            event.enemiesInScan = count;
          }
        }
        if (event.kind !== "flash" || flashed.has(event)) continue;
        flashed.add(event);
        for (const [side, team] of current.entries()) {
          if (side === event.side && ["Leer", "Dizzy"].includes(event.name)) continue;
          const directional = !omnidirectionalFlashes.has(event.name);
          for (const [index, point] of team.entries()) {
            if (!living[side][index] || !shotIsClear(board, event.landing, point, screens, 11 * scale)) continue;
            if (directional) {
              const gap = distance(event.landing, point);
              const lookAngle = angleTo(point, event.landing);
              if (gap > 2.5 * scale && Math.abs(angleDifference(lookAngle, tracks[side][index].facing)) > Math.PI * .58) {
                continue;
              }
            }
            if (round.skirmish && blindUntil[side][index] <= seconds) {
              const field = side === event.side ? "alliesBlinded" : "enemiesBlinded";
              event[field] = (event[field] || 0) + 1;
            }
            blindUntil[side][index] = Math.max(blindUntil[side][index], seconds + 2);
          }
        }
      }

      const flushed = tracks.map(() => Array(5).fill(false));
      for (const effect of obstacles) {
        const enemy = 1 - effect.side;
        if (effect.kind === "disrupt") {
          for (let slot = 0; slot < 5; slot++) {
            if (living[enemy][slot] && covers(effect.area, current[enemy][slot], 1.5 * scale)) {
              disruptedUntil[enemy][slot] = Math.max(disruptedUntil[enemy][slot], seconds + 2.6);
            }
          }
        } else if (effect.kind === "denial") {
          for (let slot = 0; slot < 5; slot++) {
            if (living[enemy][slot] && covers(effect.area, current[enemy][slot], .5 * scale)) {
              flushed[enemy][slot] = true;
            }
          }
        }
      }

      const blinded = blindUntil.map((team) => team.map((until) => seconds < until));
      const disrupted = disruptedUntil.map((team) => team.map((until) => seconds < until));
      const scanned = scannedUntil.map((team) => team.map((until) => seconds < until));
      vision[phase].push({ screens, blinded });
      const observedPositions = round.skirmish?.policies ? current.map((team) => [...team]) : current;
      const survivors = living.map((team) => team.filter(Boolean).length);
      const secondsLeft = (1 - time) * ChampionsTactics.phaseDuration(round, phase);
      const spike = ChampionsTactics.spikePosition(lane, round);
      const moving = tracks.map(() => Array(5).fill(false));
      const entryBurst = tracks.map(() => Array(5).fill(false));

      // Transfer spike carrier to closest living attacker if the designated planter died in Execute.
      if (phase === 2 && round.planted) {
        const atkTeam = tracks[round.attack];
        const hasLivingPlanter = atkTeam.some((tr, idx) => tr.planting && living[round.attack][idx]);
        if (!hasLivingPlanter) {
          let bestSlot = -1;
          let bestDist = Infinity;
          for (let idx = 0; idx < 5; idx++) {
            if (!living[round.attack][idx]) continue;
            const d = distance(current[round.attack][idx], spike) + (idx === attackRoles.lurk ? 20 : 0);
            if (d < bestDist) { bestDist = d; bestSlot = idx; }
          }
          if (bestSlot >= 0) {
            atkTeam.forEach((tr, idx) => {
              tr.planting = idx === bestSlot;
              if (tr.planting) tr.objective = null;
            });
          }
        }
      }

      const channeling = tracks.map(() => Array(5).fill(false));
      const mobilityBurst = tracks.map(() => Array(5).fill(false));
      for (let e = 0; e < events.length; e++) {
        const ev = events[e];
        if (ev.phase !== phase) continue;
        if (ev.hold && time >= ev.time && time < ev.time + ev.hold) channeling[ev.side][ev.index] = true;
        if (ev.delivery === "move" && time >= ev.time && time < ev.time + .13) mobilityBurst[ev.side][ev.index] = true;
      }

      for (const [side, team] of tracks.entries()) {
        for (const [index, track] of team.entries()) {
          const channel = channeling[side][index];
          const mobility = mobilityBurst[side][index];
          entryBurst[side][index] = mobility;
          const defusing = phase === 3 && side !== round.attack && index === round.defusing;
          const before = track.cursor;
          let intent = null;
          let state = !living[side][index] ? "Eliminated" : channel ? "Guiding utility"
            : defusing ? "Defusing" : "Holding position";
          if (living[side][index] && !channel && !defusing) {
            let objective;
            if (round.skirmish && phase >= 2 && phase < 4) {
              const attacking = side === round.attack;
              const spawn = layout[attacking ? "attack" : "defense"];
              const enemy = 1 - side;
              const rifle = ["Vandal", "Phantom"].includes(round.buys?.[side]?.players[index]?.gun);
              const carriesNextRound = round.number !== 12 && round.number < 24
                && !(round.before?.[enemy] >= 12 && round.before[enemy] > round.before[side]);
              const losingNumbers = survivors[enemy] >= survivors[side] + 2 && survivors[side] <= 2;
              const needsWinNow = attacking !== Boolean(round.planted);
              if (!track.saving && phase === 3 && needsWinNow && rifle && carriesNextRound && losingNumbers && secondsLeft <= 18) {
                const runSeconds = (board.navigate(position(track), spike).length - 1) / (4.5 * scale);
                const canDefuseNow = !attacking && secondsLeft >= 7 && distance(position(track), spike) <= 2.5 * scale;
                track.saving = !canDefuseNow && (secondsLeft <= runSeconds + (attacking ? 5 : 10)
                  || survivors[enemy] >= survivors[side] + 3);
              }
              const confirmedSite = phase === 2 && !attacking
                && (round.kills.length > 0 || round.planted || hasSiteConfirm(side, lane.target, 22 * scale, seconds, obstacles)
                  || hasSiteConfirm(side, lane.main, 16 * scale, seconds, obstacles) || time >= .72);
              const retakeStaging = phase === 3 && !attacking && round.planted
                && round.retake === "Group and clear" && time < .22 && survivors[side] >= 2;
              if (track.saving) {
                objective = "Saving rifle";
              } else if (phase === 2 && track.holdOffSite && confirmedSite) {
                objective = "Rotating to support";
              } else if (phase === 2 && attacking && ((time >= .25 && track.planting) || time >= .42)) {
                objective = "Supporting the plant";
              } else if (retakeStaging) {
                objective = "Staging retake";
              } else if (phase === 3 && !attacking && round.planted) {
                objective = "Retaking the site";
              } else if (phase === 3 && attacking && round.planted) {
                objective = round.defusing != null ? "Stopping the defuse" : "Holding post-plant";
              } else if (phase === 3 && attacking && !round.planted) {
                objective = "Clearing the site";
              }
              if (objective && track.objective !== objective) {
                let target = spike;
                if (objective === "Saving rifle") {
                  target = spawn;
                } else if (objective === "Stopping the defuse") {
                  target = spike;
                } else if (phase === 2 && !attacking) {
                  target = index === roles[side].lead ? lane.back : index === roles[side].support ? lane.link
                    : lane.back.map((v, axis) => (v + lane.target[axis]) / 2);
                } else if (objective === "Supporting the plant") {
                  target = track.planting ? spike
                    : index === roles[side].lead ? lane.target.map((v, axis) => v * .65 + lane.back[axis] * .35)
                      : index === roles[side].support ? lane.target
                        : index === roles[side].lurk ? (round.plan === "Lurk" ? lane.back : lane.link)
                          : offset(spike.map((value, axis) => (value * 3 + (index % 2 ? lane.link : lane.main)[axis]) / 4), index);
                } else if (objective === "Staging retake") {
                  target = index % 2 ? lane.link : lane.back;
                } else if (objective === "Retaking the site") {
                  target = track.defusing || secondsLeft < 13 ? spike
                    : offset(spike.map((value, axis) => (value * 3 + (index % 2 ? lane.link : lane.back)[axis]) / 4), index);
                } else if (objective === "Holding post-plant") {
                  if (round.postPlant === "Push CT" && index === roles[side].lead) {
                    target = lane.back.map((v, axis) => v * .65 + layout.defense[axis] * .35);
                  } else {
                    const candidates = round.postPlant === "Open plant"
                      ? [
                        spike.map((v, axis) => v * .4 + lane.main[axis] * .6),
                        spike.map((v, axis) => v * .55 + lane.main[axis] * .45),
                        spike.map((v, axis) => v * .5 + lane.link[axis] * .5),
                        spike.map((v, axis) => v * .5 + lane.back[axis] * .5),
                      ]
                      : [
                        spike.map((v, axis) => v * .5 + lane.back[axis] * .5),
                        spike.map((v, axis) => v * .55 + lane.link[axis] * .45),
                        spike.map((v, axis) => v * .55 + lane.main[axis] * .45),
                        spike.map((v, axis) => v * .65 + lane.target[axis] * .35),
                      ];
                    const clearSpots = candidates.filter((pt) => board.clear(pt, spike));
                    const pool = clearSpots.length ? clearSpots : [spike];
                    target = offset(pool[index % pool.length], index);
                  }
                } else if (objective === "Clearing the site") {
                  target = index === roles[side].lead ? lane.target : offset(spike, index);
                }
                track.cells = join(track.cells.slice(0, track.cursor + 1), board.navigate(position(track), target));
                track.objective = objective;
              }
              if (objective) state = objective;
            }
            const pace = (track.cells.length - 1) / (steps * .86);
            const clearPace = 4.5 * scale * ChampionsTactics.phaseDuration(round, phase) / steps;
            const policy = phase > 0 && phase < 4 ? round.skirmish?.policies?.[side]?.[index] : null;
            const learnedPace = policy && track.cursor < track.cells.length - 1
              ? SkirmishPolicy.pace(policy, policyInputs(side, index, time, living, observedPositions, screens))
              : 1;
            const debuffScale = disrupted[side][index] ? .55 : flushed[side][index] ? 1.25 : 1;
            const factor = (objective ? Math.max(1, learnedPace) : learnedPace) * debuffScale;
            if (track.cursor < track.cells.length - 1) {
              intent = factor === 0 ? "Hold" : factor > 1 ? "Hurry" : "Advance";
            }
            track.carry += Math.max(pace * (mobility ? 1.9 : 1), track.held ? clearPace : 0,
              objective ? clearPace : 0) * factor;
            const tradeActive = round.skirmish && recentKills.some((k) => k.side !== side && seconds - k.seconds <= 3.5);
            while (track.carry >= 1 && track.cursor < track.cells.length - 1) {
              const cell = track.cells[track.cursor + 1];
              const here = position(track);
              const opponents = phase && !(objective || mobility || tradeActive || (track.heldTicks || 0) >= 4)
                ? current[1 - side].filter((at, enemy) => living[1 - side][enemy]
                  && distance(cell, at) < 7.5 * scale && board.clear(cell, at))
                : [];
              const contested = opponents.some((at) => {
                const gap = distance(cell, at);
                if (gap >= distance(here, at)) return false;
                if (gap < 1.8 * scale) return true;
                if (round.skirmish && observedPositions[side].some((ally, slot) =>
                  slot !== index && living[side][slot] && distance(here, ally) < 11 * scale && board.clear(here, ally))) return false;
                return !obstacles.some((effect) => {
                  if (effect.side !== side) return false;
                  if (["smoke", "wall"].includes(effect.kind)) {
                    const middle = cell.map((v, axis) => (v + at[axis]) / 2);
                    return [cell, at, middle].some((point) => covers(effect.area, point, .35));
                  }
                  if (effect.kind === "flash" && distance(effect.landing, at) <= 11 * scale
                    && board.clear(effect.landing, at)) return true;
                  return covers(effect.area, at, 1.4 * scale);
                });
              });
              const denied = obstacles.find((effect) => effect.side !== side && ["denial", "barrier"].includes(effect.kind)
                && covers(effect.area, cell) && distance(cell, effect.area.center) < distance(here, effect.area.center));
              if (denied && !contested && round.skirmish) {
                denied.cast.blockedMovementTicks = (denied.cast.blockedMovementTicks || 0) + 1;
              }
              if (contested || denied) {
                state = contested ? "Enemy contesting route" : "Utility blocking route";
                stopped++;
                track.held = true;
                track.heldTicks = (track.heldTicks || 0) + 1;
                track.carry = 0;
                break;
              }
              track.cursor++;
              track.carry--;
              track.heldTicks = 0;
              track.routeFacing = Math.atan2(cell[1] - here[1], cell[0] - here[0]);
              current[side][index] = cell;
            }
          }
          const moved = track.cursor > before;
          track.movedThisTick = moved;
          moving[side][index] = moved;
          track.samples.push(track.cursor);
          if (track.decisions) {
            track.decisions.push({ intent, state, cellsMoved: track.cursor - before });
          }
        }
      }

      const clearLos = new Uint8Array(25);
      if (phase > 0 && phase < 4) {
        for (let i = 0; i < 5; i++) {
          if (!living[0][i]) continue;
          for (let j = 0; j < 5; j++) {
            if (!living[1][j]) continue;
            if (shotIsClear(board, current[0][i], current[1][j], screens, visionRange * scale)) {
              clearLos[i * 5 + j] = 1;
            }
          }
        }
      }
      const isClearPair = (side, a, b) => Boolean(clearLos[side === 0 ? a * 5 + b : b * 5 + a]);

      if (round.skirmish && phase > 0 && phase < 4) {
        for (const side of [0, 1]) {
          for (let index = 0; index < 5; index++) {
            const defusing = phase === 3 && side !== round.attack && index === round.defusing;
            if (living[side][index] && !defusing) {
              chooseFacing(side, index, tracks[side][index], position(tracks[side][index]),
                moving[side][index], living, current, screens, seconds, isClearPair);
            }
          }
        }
        for (const side of [0, 1]) {
          const enemy = 1 - side;
          for (let i = 0; i < 5; i++) {
            if (!living[side][i]) continue;
            for (let j = 0; j < 5; j++) {
              if (!living[enemy][j]) continue;
              if (isClearPair(side, i, j) && inSightCone(current[side][i], current[enemy][j], tracks[side][i].facing)) {
                reportIntel(side, current[enemy][j], seconds + 4.0, "sight", j);
              }
            }
          }
        }
      }

      stoppedByPhase[phase] = stopped;
      if (resolveContact && phase > 0 && phase < 4) {
        const canShoot = (side, shooter, victim) => living[side][shooter] && living[1 - side][victim]
          && !blinded[side][shooter]
          && !events.some((event) => event.side === side && event.index === shooter && event.phase === phase
            && event.hold && event.time <= time && time < event.time + event.hold)
          && (!round.skirmish || inSightCone(current[side][shooter], current[1 - side][victim], tracks[side][shooter].facing))
          && isClearPair(side, shooter, victim);
        const context = {
          blinded, disrupted, flushed, scanned, moving, entryBurst,
          seconds, secondsLeft, screens, intel, recentKills, spike,
        };
        const shot = resolveContact(phase, time, current, canShoot, context);
        if (shot) {
          const { side, killer, origin, impact } = shot;
          const shotAngle = Math.atan2(impact[1] - origin[1], impact[0] - origin[0]);
          const turn = angleDifference(shotAngle, tracks[side][killer].facing);
          tracks[side][killer].facing += Math.max(-sightHalfAngle, Math.min(sightHalfAngle, turn));
          recentKills.push({ ...shot, seconds });
          reportIntel(1 - side, origin, seconds + 4.5, "kill", killer);
          reportIntel(side, impact, seconds + 3.5, "trade", shot.victim);
        }
      }
      for (const team of tracks) for (const track of team) track.headings.push(track.facing);
    }

    function moveTo(next, time, events) {
      while (phase < next) {
        if (phase >= 0) while (tick < steps) advance(events);
        start(phase + 1);
      }
      while (tick < Math.floor(time * steps)) advance(events);
    }

    return {
      moveTo,
      position: (side, index) => position(tracks[side][index]),
      heading: (side, index) => tracks[side][index]?.facing ?? 0,
      latestThreatNear,
      hasSiteConfirm,
      intel,
      frames,
      vision,
      stoppedByPhase,
    };
  }

  const tickAt = (progress) => Math.min(steps, Math.max(0, Math.floor(progress * steps + 1e-9)));

  function sightCone(board, map, track, frames, side, index, progress) {
    const tick = tickAt(progress);
    const { point } = recordedPosition(track, progress);
    const angle = track.headings[tick];
    const { screens, blinded } = frames[tick];
    const blind = blinded[side][index];
    const range = blind ? 2 : visionRange * ChampionsAbilityGeometry.scaleFor(map);
    const halfBeams = ChampionsTactics.mapCover[map]?.length ? 16 : 4;
    const rays = Array.from({ length: 2 * halfBeams + 1 }, (_, beam) => {
      const heading = angle + (beam - halfBeams) * sightHalfAngle / halfBeams;
      let endpoint = point;
      for (let reach = .5; reach <= range; reach += .5) {
        const sample = [point[0] + Math.cos(heading) * reach, point[1] + Math.sin(heading) * reach];
        if (!board.contains(sample) || screens.some((area) => covers(area, sample))) break;
        endpoint = sample;
      }
      return endpoint;
    });
    return { point, rays, blind, angle };
  }

  function recordedPosition(track, progress) {
    const tick = tickAt(progress);
    const cell = track.samples[tick];
    return { tick, cell, point: track.cells[cell], decision: track.decisions?.[tick] };
  }

  function playback(track, time) {
    const frame = time * steps;
    const tick = Math.floor(frame);
    const start = track.samples[tick];
    const end = track.samples[Math.min(steps, tick + 1)];
    const position = start + (end - start) * (frame - tick);
    const cell = Math.floor(position);
    const from = track.cells[cell];
    const to = track.cells[Math.min(track.cells.length - 1, cell + 1)];
    return { cell, point: from.map((value, i) => value + (to[i] - value) * (position - cell)) };
  }
  return { terrain, openTerrain, create, playback, recordedPosition, tickAt, steps, shotIsClear, inSightCone,
    sightCone, arrivalTime, travelTime };
})();
