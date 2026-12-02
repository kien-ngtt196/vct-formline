const ChampionsSmokes = (() => {
  // Choke lips and the direction into the denied lane, calibrated on the local radar artwork.
  // Site executes follow the linked smoke guides with wall-to-wall flush doorway centering.
  // Ranked defense variants: https://turbosmurfs.gg/article/valorant-essential-tips-and-tricks-to-place-smokes
  // Width is the doorway opening in world meters (clamped <= 5.8 m so single smokes cover
  // both jambs without over-bulging into friendly space).
  const s = (name, x, y, insideX, insideY, width = 5.4) => ({ name, lip: [x, y], inside: [insideX, insideY], width });
  const maps = {
    Ascent: {
      // https://www.oneesports.gg/valorant/best-ascent-smokes-valorant-map/
      mid: [s("Bottom Mid", 35.5, 49.0, 29.5, 49.0, 4.9), s("Top Mid", 68.0, 38.0, 70.0, 32.0, 4.3)],
      midBySite: { B: s("Mid Catwalk toward A", 45.5, 39.5, 43.8, 33.7, 5.7) },
      A: {
        cuts: [s("A Heaven", 28.5, 20.5, 24.2, 16.3, 5.7), s("A Tree door", 39.4, 23.5, 39.3, 29.5, 4.6)],
        split: [0], entry: s("A Main exit", 44.0, 14.6, 50.0, 14.6, 5.8),
        cross: s("A Generator crossing", 33.2, 20.9, 28.1, 17.7, 3.6),
      },
      B: {
        cuts: [s("B Market door", 31.9, 60.7, 34.6, 55.3, 5.7), s("B CT entrance", 21.2, 65.3, 15.6, 63.0, 5.8)],
        split: [1], entry: s("B Main exit", 37.9, 75.9, 43.4, 73.4, 5.7),
        cross: s("B lane crossing", 35.2, 74.7, 31.0, 79.0, 5.7),
      },
    },
    Haven: {
      // https://dotesports.com/valorant/news/best-smoke-spots-for-every-map-in-valorant
      mid: [s("B entrance from Mid", 47.1, 50.6, 41.1, 50.3, 5.0), s("Mid Window", 68.2, 44.7, 73.9, 42.8, 5.7)],
      A: {
        cuts: [s("A Heaven window", 28.7, 15.6, 22.8, 16.1, 5.8), s("A defender entrance", 29.6, 25.1, 27.8, 30.8, 5.3)],
        entry: s("A Long exit", 46.5, 13.5, 52.5, 13.5, 5.3), secondary: s("A Short exit", 47.6, 24.9, 49.3, 30.7, 5.3),
        push: s("A Lobby", 57.5, 38.5, 63.0, 41.1, 5.0),
        cross: s("A default crossing", 34.9, 17.5, 32.2, 12.2, 5.8),
      },
      B: {
        cuts: [s("A Link to B", 36.8, 40.8, 39.8, 35.6, 3.0), s("C Link to B", 36.6, 59.0, 35.4, 64.9, 5.7)],
        entry: s("B entrance from Mid", 47.1, 50.6, 53.1, 50.9, 5.0),
      },
      C: {
        cuts: [s("C defender entrance", 28.9, 76.8, 30.1, 70.9, 5.0), s("C Garage exit", 41.5, 68.7, 40.8, 62.7, 5.3)],
        split: [0], entry: s("C Long exit", 51.5, 84.0, 57.5, 84.0, 5.8),
        secondary: s("Garage doors", 54.5, 66.5, 60.4, 67.3, 2.8),
        cross: s("C default crossing", 39.1, 85.1, 33.2, 84.1, 5.8),
      },
    },
    Split: {
      // https://road2radiant.pro/en/guides/maps/split
      mid: [s("Mid Mail", 47.6, 58.7, 45.1, 64.2, 5.8), s("Mid Bottom", 56.8, 51.2, 62.3, 48.6, 4.8)],
      midBySite: { B: s("Mid Vent toward A", 43.9, 51.1, 38.4, 48.7, 5.8) },
      A: {
        cuts: [s("A Screens exit", 20.5, 21.1, 14.5, 21.1, 5.4), s("A Heaven drop", 35.2, 22.8, 35.6, 28.8, 5.8)],
        split: [0], entry: s("A Main exit", 42.5, 21.1, 48.5, 21.1, 4.8),
        secondary: s("A Ramps", 49.2, 28.8, 51.1, 34.5, 5.4),
        cross: s("A site crossing", 33.9, 19.1, 28.6, 16.4, 5.5),
      },
      B: {
        cuts: [s("B Heaven drop", 35.5, 79.5, 39.9, 75.5, 5.8), s("B CT Alley", 24.4, 80.3, 18.8, 78.3, 5.1)],
        split: [1], entry: s("B Garage exit", 41.6, 88.0, 42.8, 93.9, 5.8),
        cross: s("B pillar crossing", 34.9, 86.8, 29.8, 90.0, 2.8),
      },
    },
    Lotus: {
      // https://www.oneesports.gg/valorant/best-smokes-on-valorant-map-lotus/
      mid: [s("A Stairs from Rubble", 74.6, 36.0, 75.5, 30.1, 5.8), s("B Pillars", 48.6, 52.8, 50.2, 58.6, 2.8)],
      A: {
        cuts: [s("A Drop exit", 76.9, 33.5, 71.0, 34.3, 5.6), s("A Top exit", 79.7, 27.0, 77.9, 21.3, 5.8)],
        control: s("A Stairs from Rubble", 74.6, 36.0, 75.5, 30.1, 5.8),
        entry: s("A Main exit", 81.4, 43.1, 83.5, 48.8, 3.0),
        secondary: s("A Tree door", 84.6, 40.3, 78.7, 39.4, 5.6),
        push: s("A Root", 73.4, 57.7, 69.9, 62.6, 5.8),
        cross: s("A Hut crossing", 81.1, 34.9, 82.6, 40.7, 5.6),
      },
      B: {
        cuts: [s("C Link to B", 42.0, 36.9, 36.0, 36.9, 5.2), s("B Upper exit", 53.1, 39.4, 53.1, 33.4, 5.8),
          s("A Link to B", 56.0, 49.1, 62.0, 49.1, 4.5)],
        split: [0, 1], entry: s("B Main exit", 43.5, 51.1, 43.5, 57.1, 5.8),
        secondary: s("A Link to B", 56.0, 49.1, 62.0, 49.1, 4.5),
      },
      C: {
        cuts: [s("C Waterfall exit", 21.7, 45.5, 27.7, 45.5, 5.8), s("C Hall exit", 12.9, 36.8, 12.9, 30.8, 5.6)],
        split: [1], entry: s("C Main exit", 18.9, 54.1, 24.9, 54.1, 5.8),
        secondary: s("C Bend exit", 17.4, 45.8, 12.8, 49.7, 5.8),
        push: s("C Lobby", 31.3, 57.1, 26.7, 61.0, 5.8),
        cross: s("C mound crossing", 13.2, 43.8, 12.5, 37.9, 5.8),
      },
    },
    Sunset: {
      // https://road2radiant.pro/en/guides/setups/omen
      mid: [s("Mid Top arch", 50.0, 36.0, 50.0, 30.0, 5.8), s("Mid Tiles exit", 57.0, 56.4, 58.2, 62.3, 5.8)],
      A: {
        cuts: [s("A Alley exit", 81.0, 25.2, 80.0, 19.3, 5.8), s("A Link exit", 74.0, 40.0, 68.0, 40.0, 5.5)],
        split: [0], entry: s("A Main exit", 79.0, 52.0, 79.0, 58.0, 5.5),
        secondary: s("A Elbow exit", 86.2, 48.8, 92.0, 50.4, 5.8),
        cross: s("A box crossing", 82.4, 42.1, 87.6, 39.1, 5.1),
      },
      B: {
        cuts: [s("B Market entrance", 26.4, 37.9, 30.0, 42.7, 5.8), s("B Boba exit", 13.0, 32.6, 14.5, 26.8, 2.8)],
        split: [1], entry: s("B Main exit", 14.3, 45.6, 12.3, 51.2, 5.8),
        cross: s("B pillar crossing", 17.0, 42.6, 22.9, 41.5, 2.8),
      },
    },
    Abyss: {
      // https://dotesports.com/valorant/news/best-smoke-spots-on-abyss-valorant-map
      mid: [s("Mid Top stairs", 38.3, 44.6, 32.4, 43.8, 5.8), s("Mid Bottom entrance", 59.5, 54.0, 65.4, 54.8, 5.8)],
      A: {
        cuts: [s("A Tower window", 44.1, 23.8, 48.8, 27.5, 5.8), s("A Security entrance", 29.8, 10.3, 23.9, 9.4, 5.8)],
        entry: s("A Main exit", 57.0, 11.6, 63.0, 11.6, 5.8),
        cross: s("A bridge crossing", 45.9, 12.9, 51.7, 14.4, 5.2),
      },
      B: {
        cuts: [s("B Tower window", 29.3, 83.3, 26.3, 78.1, 3.0), s("B Link entrance", 28.0, 76.0, 28.0, 70.0, 4.9)],
        split: [0], entry: s("B Main exit", 54.0, 86.1, 60.0, 86.1, 5.8),
        cross: s("B site crossing", 50.2, 86.1, 44.4, 87.7, 5.8),
      },
    },
    Summit: {
      // Summit creator demonstrations: https://road2radiant.pro/en/guides/maps/summit
      mid: [s("Mid Window", 48.1, 35.0, 48.1, 29.0, 5.8), s("Mid Tiles exit", 40.0, 61.5, 34.6, 59.0, 5.7)],
      A: {
        cuts: [s("A Art exit", 81.0, 30.0, 79.3, 24.2, 5.8), s("A Cave exit", 94.9, 30.9, 99.1, 26.6, 5.8),
          s("A Link exit", 73.8, 39.5, 76.9, 34.4, 5.7)],
        split: [0, 1], entry: s("A Main exit", 81.1, 51.5, 81.1, 57.5, 5.8),
        cross: s("A Garden crossing", 84.8, 44.3, 90.3, 46.8, 5.3),
      },
      B: {
        cuts: [s("B Tower exit", 16.9, 31.7, 14.4, 37.2, 2.8),
          s("B Trophy / Link", 27.2, 40.9, 32.3, 44.1, 4.7),
          s("B Gym exit", 13.6, 24.2, 13.6, 18.2, 5.8)],
        split: [0, 2], entry: s("B Main exit", 26.1, 53.4, 26.1, 59.4, 5.8),
        cross: s("B site crossing", 17.0, 35.0, 12.8, 30.8, 2.8),
      },
    },
    Bind: {
      // Bind has no mid; early control cuts A Short/Lamps or B Long.
      A: {
        cuts: [s("A Heaven", 76.0, 23.2, 76.0, 17.2, 5.5), s("A Lamps", 64.4, 31.6, 58.7, 33.7, 5.5)],
        split: [0], entry: s("A Short approach", 68.7, 50.3, 70.1, 56.2, 3.4),
        secondary: s("A Showers exit", 80.6, 41.8, 85.6, 45.1, 5.8),
        cross: s("A Truck crossing", 77.5, 33.2, 76.4, 27.3, 5.8),
      },
      B: {
        cuts: [s("B Halls", 21.6, 19.3, 18.4, 14.2, 5.8), s("B Elbow", 22.7, 27.5, 16.8, 26.5, 4.2)],
        split: [0], entry: s("B Long approach", 20.1, 38.7, 18.6, 44.5, 3.0),
        secondary: s("B Hookah window", 32.5, 31.2, 31.4, 37.1, 5.8),
        cross: s("B Container crossing", 24.8, 30.1, 22.7, 24.4, 5.8),
      },
    },
    Breeze: {
      mid: [s("Mid Top Nest", 46.9, 24.9, 48.5, 19.1, 3.0), s("Mid Bottom Pillar", 44.2, 52.9, 46.8, 58.3, 5.8)],
      A: {
        cuts: [s("A Bridge", 77.3, 31.7, 71.4, 30.6, 5.8), s("A Doors", 66.3, 45.3, 60.4, 46.5, 5.8)],
        split: [0], entry: s("A Main", 79.1, 57.6, 74.8, 61.8, 5.4),
        cross: s("A Pyramid crossing", 84.0, 44.7, 80.9, 39.6, 3.9),
      },
      B: {
        cuts: [s("B Arches", 25.4, 24.3, 30.5, 21.1, 5.8), s("B Tunnel", 25.1, 44.0, 27.0, 49.7, 5.8)],
        split: [0], entry: s("B Main", 13.9, 45.0, 13.9, 51.0, 5.8),
        cross: s("B Pillar crossing", 18.1, 32.1, 22.4, 27.9, 5.8),
      },
    },
    Corrode: {
      mid: [s("Mid defender approach", 48.6, 40.6, 42.8, 42.1, 5.7), s("Mid attacker approach", 57.1, 53.9, 63.1, 53.0, 5.4)],
      A: {
        cuts: [s("A defender entrance", 32.3, 23.3, 26.6, 25.2, 5.7), s("A Link", 44.1, 34.0, 45.3, 39.9, 4.6)],
        split: [0], entry: s("A Main", 55.4, 25.4, 61.1, 27.3, 2.8),
        cross: s("A Site crossing", 42.0, 20.2, 38.8, 25.2, 5.7),
      },
      B: {
        cuts: [s("B Tower", 28.9, 78.1, 25.9, 83.3, 5.7), s("B Link", 40.0, 64.5, 41.1, 58.6, 5.0)],
        split: [0], entry: s("B Main", 50.6, 85.1, 54.8, 80.8, 5.4),
        cross: s("B Site crossing", 35.3, 78.2, 32.9, 72.7, 5.8),
      },
    },
    Fracture: {
      A: {
        cuts: [s("A defender entrance", 69.9, 50.0, 64.9, 46.5, 3.5), s("A Rope", 66.6, 55.9, 60.7, 57.0, 5.8)],
        split: [0], entry: s("A Main", 83.5, 61.5, 82.4, 67.4, 5.1),
        secondary: s("A Dish", 74.4, 36.9, 71.1, 31.9, 3.5),
        cross: s("A Site crossing", 82.0, 48.0, 76.2, 46.5, 4.0),
      },
      B: {
        cuts: [s("B Generator", 18.0, 49.6, 24.0, 49.6, 4.8), s("B Canteen", 34.1, 52.8, 39.5, 55.3, 5.4)],
        split: [0], entry: s("B Main", 13.6, 68.6, 16.1, 74.1, 5.8),
        secondary: s("B Arcade", 16.3, 39.3, 18.2, 33.6, 5.1),
        cross: s("B Site crossing", 16.4, 49.6, 22.2, 51.1, 5.1),
      },
    },
    Icebox: {
      mid: [s("Mid Top", 51.9, 46.3, 57.1, 43.3, 3.0), s("Mid Bottom", 49.1, 54.4, 43.3, 53.1, 3.1)],
      A: {
        cuts: [s("A Screens", 77.4, 67.1, 83.2, 65.4, 5.8), s("A Rafters", 55.2, 73.8, 51.1, 69.4, 5.8)],
        split: [0], entry: s("A approach", 46.6, 80.5, 41.2, 77.9, 5.8),
        cross: s("A Site crossing", 68.0, 79.0, 67.1, 73.1, 5.8),
      },
      B: {
        cuts: [s("B Snowman", 68.5, 16.6, 74.3, 15.1, 5.8), s("B Orange", 58.0, 35.6, 59.5, 29.8, 5.8)],
        split: [0], entry: s("B approach", 42.0, 34.0, 40.0, 40.0, 5.6),
        cross: s("B Yellow crossing", 64.5, 21.8, 65.5, 27.7, 5.8),
      },
    },
    Pearl: {
      mid: [s("Mid defender approach", 57.5, 51.4, 54.5, 46.2, 5.8), s("Mid attacker approach", 62.2, 59.5, 58.4, 64.1, 4.8)],
      A: {
        cuts: [s("A Secret", 78.5, 26.3, 72.8, 24.5, 5.8), s("A Link", 73.8, 50.3, 69.1, 53.9, 3.8)],
        split: [0], entry: s("A Main", 90.5, 54.7, 91.6, 60.6, 5.1),
        cross: s("A Dugout crossing", 82.3, 40.7, 80.0, 46.2, 5.8),
      },
      B: {
        cuts: [s("B Hall", 11.4, 31.1, 10.3, 25.2, 5.8), s("B Link", 24.3, 46.6, 27.3, 51.8, 5.1)],
        split: [0], entry: s("B Main", 11.6, 56.5, 10.5, 62.4, 5.4),
        cross: s("B Pillar crossing", 17.6, 36.0, 23.4, 37.7, 5.8),
      },
    },
  };
  maps.Bind.mid = [maps.Bind.A.cuts[1], maps.Bind.B.entry];
  maps.Fracture.mid = [maps.Fracture.A.cuts[1], maps.Fracture.B.entry];

  const seconds = {
    "Dark Cover": 15, "Sky Smoke": 19.25, Nebula: 14.25, Ruse: 14, Cove: 19.25,
    Cloudburst: 2.5, "Cyber Cage": 7.25, Waveform: 16.75,
    // A modeled fuel window for Viper's toggled smokes.
    "Poison Cloud": 12, "Toxic Screen": 12, "High Tide": 15,
  };
  const wallNames = new Set(["Toxic Screen", "High Tide"]);
  const clipDuration = (event) => seconds[event.name];
  const now = (round, phase, fraction) => ChampionsTactics.phaseStart(round, phase)
    + fraction * ChampionsTactics.phaseDuration(round, phase);

  function placement(map, name, spot, origin, terrain) {
    const scale = ChampionsAbilityGeometry.scaleFor(map);
    if (wallNames.has(name)) {
      if (!spot.wall) return null;
      const [dx, dy] = spot.lip.map((value, i) => value - origin[i]);
      const length = Math.hypot(dx, dy);
      if (length < 1.5 * scale || length > 58 * scale) return null;
      const perpendicular = [-dy / length, dx / length];
      const toward = spot.inside.map((value, i) => value - spot.lip[i]);
      if (Math.abs((toward[0] * perpendicular[0] + toward[1] * perpendicular[1])
        / Math.hypot(...toward)) < .5) return null;
      return spot.lip;
    }
    const footprint = ChampionsAbilityGeometry.footprint(map, name, origin, spot.lip);
    if (footprint?.shape !== "circle") return null;
    if (spot.centered) return [...spot.lip];
    const [dx, dy] = spot.inside.map((value, i) => value - spot.lip[i]);
    const length = Math.hypot(dx, dy);
    if (!length) return null;
    // Fit the circle across BOTH jambs. A full-radius offset is only tangent at
    // the midpoint and leaves corner gaps; a fixed .85 inset bulges on narrow doors.
    const halfWidth = spot.width * scale / 2;
    if (halfWidth >= footprint.radius) return null;
    const inset = Math.sqrt(footprint.radius ** 2 - halfWidth ** 2) - .10 * scale;
    const point = [spot.lip[0] + dx / length * inset, spot.lip[1] + dy / length * inset];
    if (point.some((value) => !Number.isFinite(value) || value < 0 || value > 100)) return null;
    // Check the artwork, but NEVER move a precision smoke to the integer movement
    // grid: that changes its depth and can put its edge back on the friendly side.
    const snapped = terrain.snap(point);
    if (!snapped || Math.hypot(snapped[0] - point[0], snapped[1] - point[1]) > 1.5 * scale) return null;
    return point;
  }

  function timing(event, castTime) {
    const duration = clipDuration(event);
    if (!duration) return null;
    const delay = event.name === "Dark Cover" ? event.distance / 64 + .3
      : event.name === "Sky Smoke" ? 1
        : event.delivery === "cast" ? .6 : 1;
    return { starts: castTime + delay, ends: castTime + delay + duration };
  }

  function uses(map, round, context) {
    const profile = maps[map];
    if (!profile?.[round.site]) return [];
    const site = profile[round.site];
    const alternate = profile[round.alternate];
    const mask = site.split && ["Split", "Mid to"].includes(round.plan) ? site.split : site.cuts.map((_, i) => i);
    const settings = round.skirmish?.smokePolicy?.[round.site];
    const attackKey = round.plan === "Fake" ? "fake" : ["Split", "Mid to"].includes(round.plan) ? "split" : "execute";
    const attackStyle = settings?.[attackKey];
    const defenseStyle = settings?.defense;
    const cuts = mask.map((index) => site.cuts[index]);
    if (attackStyle === "alternate") cuts.reverse();
    const mid = ["Split", "Mid to"].includes(round.plan);
    const fast = round.plan === "Rush";
    const slow = ["Default", "Slow execute", "Lurk"].includes(round.plan);
    const executeAt = attackStyle === "early" ? .06 : fast ? .12 : .25;
    const reserve = Math.min(cuts.length, 2);
    const neededBy = now(round, 2, executeAt);
    if (context === "opening") {
      return [
        ...(round.skirmish && fast && site.control ? [{ attack: true, time: round.skirmish.smokeAt ?? .10,
          spot: site.control, use: "screens the opening cross", reserve, neededBy }] : []),
        ...(round.plan === "Fake" && attackStyle !== "alternate" ? [{ attack: true, time: attackStyle === "early" ? .05 : .10, spot: alternate.cuts[0],
          use: `sells the ${round.alternate} fake while preserving the real hit`, reserve, neededBy }] : []),
        ...(slow ? [{ attack: true, time: round.skirmish?.smokeAt ?? .10,
          spot: site.control || profile.midBySite?.[round.site] || profile.mid[0],
          use: "denies early information and supports the default", reserve, neededBy }] : []),
        ...(mid && attackStyle !== "alternate" ? [{ attack: true, time: .23, spot: profile.midBySite?.[round.site] || profile.mid[0],
          use: "cuts the mid sightline without smoking the connector group", reserve, neededBy }] : []),
        ...(defenseStyle === "alternate" ? [] : round.defense === "Fight mid"
          ? [{ attack: false, time: .19, spot: profile.mid[1], use: "covers a mid contest", pressure: true }]
          : round.defense === "Take space" && site.push
            ? [{ attack: false, time: .23, spot: site.push, use: "covers the defenders' push", pressure: true }]
          : fast || round.defense === "Delay"
            ? [{ attack: false, time: fast ? .15 : .38, spot: site.entry, use: "stalls the entry on contact", pressure: true }] : []),
      ];
    }
    if (context === "execute") {
      return [
        ...cuts.map((spot, i) => ({ attack: true, time: executeAt + i * (fast ? .025 : .045), spot,
          use: fast ? "seals the rotation before the rush" : "cuts a defender sightline for the committed hit" })),
        { attack: true, time: executeAt, spot: { ...(site.cross || cuts[0]), wall: true }, use: "screens the site crossing", wall: true },
        ...(site.cross ? [{ attack: true, time: .50, spot: site.cross, use: "covers the entry player", entry: true }] : []),
        { attack: false, time: defenseStyle === "early" ? .05 : fast ? .10 : .29, spot: defenseStyle === "alternate" ? (site.secondary || site.entry) : site.entry, use: "blocks the attackers' choke", pressure: true },
        ...(round.defense === "Delay" && site.secondary
          ? [{ attack: false, time: .42, spot: site.secondary, use: "cuts the second entry", pressure: true }] : []),
      ];
    }
    if (context !== "postplant" || !round.planted || round.finish === "save") return [];
    const defuseCover = round.postPlant === "Open plant" || round.finish === "clutch";
    const plant = ChampionsTactics.spikePosition(ChampionsTactics.lanesFor(map, round.site), round);
    return [
      // A flanker needs the main sightline open. An open plant instead calls for
      // cover ON the spike so the retakers can still fight the players in main.
      ...(!defuseCover && round.defense !== "Flank"
        ? [{ attack: false, time: settings?.retake === "early" ? .05 : round.retake === "Flood" ? .12 : .24, spot: site.entry,
          use: "isolates main for the retake", pressure: true }] : []),
      ...(defuseCover ? [{ attack: false, time: settings?.retake === "early" ? .30 : .52, spot: { name: "Spike defuse cover", lip: plant, centered: true },
        use: "covers the defuse while teammates watch the spam" }] : []),
      // Do not smoke off our own CT push; retain sightlines to that teammate.
      ...(round.postPlant !== "Push CT"
        ? cuts.slice(0, 2).map((spot, i) => ({ attack: true, time: .23 + i * .08, spot,
          use: "refreshes the rotation choke against the retake", pressure: true })) : []),
    ];
  }

  return { placement, timing, now, uses };
})();
