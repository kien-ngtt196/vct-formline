(() => {
  const root = document.querySelector("#simulator-workspace");
  const cardsOpen = document.querySelector("#sim-cards-open");
  const guideHelp = document.querySelector("#sim-guide-help");
  const model = ChampionsSim;
  const draft = [];
  const choiceHistory = [];
  let catalog;
  let catalogPromise = null;
  let loading = false;
  let region = "Pacific";
  let choices = [];
  let run;
  let next;
  let tab = "Groups";
  let groupName;
  let selectedReplay;
  let playing = false;
  const imageChecks = new Map();
  const guideKey = "vct-formline-simulator-guide-v1";
  let guideSeen = false;
  try { guideSeen = localStorage.getItem(guideKey) === "seen"; } catch {}

  const node = (tag, className, text) => {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  };
  const playIcon = "M7 4l13 8-13 8z";
  const restartIcon = "M3 10a9 9 0 1 1 2 8M3 4v6h6";
  const groupIcon = "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z";
  const buttonIcons = {
    "Try again": restartIcon,
    "Start tournament": playIcon,
    "Play next series": playIcon,
    "Restart draft": restartIcon,
    "New draft": "M12 5v14M5 12h14",
    Groups: groupIcon,
    Playoffs: "M3 4h6v5H3z M3 15h6v5H3z M9 6.5h4v11H9 M13 12h8",
    Match: "M3 5h18v14H3z M10 9l5 3-5 3z",
    "Team stats": "M3 20v-3a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v3 M17 13a4 4 0 0 1 4 4v3 M12 7a3 3 0 1 1-6 0 3 3 0 0 1 6 0z M16 4a3 3 0 0 1 0 6",
    "Tournament stats": "M4 3v17h17 M9 16v-4 M14 16V8 M19 16V5",
    "View champions": "M8 4h8v5a4 4 0 0 1-8 0z M8 6H4v2a4 4 0 0 0 4 4 M16 6h4v2a4 4 0 0 1-4 4 M12 13v6 M8 20h8",
    Close: "M6 6l12 12M18 6 6 18",
  };
  const controlIcon = (path) => {
    const icon = lineGraphic("0 0 24 24", path);
    icon.classList.add("sim-button-icon");
    return icon;
  };
  const button = (text, action, className = "sim-button", icon = buttonIcons[text]) => {
    const element = node("button", className, text);
    element.type = "button";
    if (icon) element.prepend(controlIcon(icon));
    element.addEventListener("click", action);
    return element;
  };
  const pause = (ms) => new Promise((resolve) => window.setTimeout(resolve, ms));
  const record = (teamId) => Object.values(run.results).reduce((scores, result) => {
    if (result.winner === teamId) scores[0]++;
    if (result.loser === teamId) scores[1]++;
    return scores;
  }, [0, 0]);

  function showGuide() {
    if (document.querySelector(".sim-guide[open]")) return;
    const pages = [
      {
        title: "Draft your five",
        text: "Pick a Duelist, Controller, Initiator, Sentinel, and Flex from past seasons. The stars show each player’s strength for that season.",
        icon: buttonIcons["Team stats"],
      },
      {
        title: "Choose a region and play",
        text: "Pick a region and start the tournament. Play the next series to watch the simulated rounds on the radar, or use the skip controls to jump ahead.",
        icon: playIcon,
      },
      {
        title: "Follow your bracket",
        text: "Check your next matchup after each series. Open Team stats for your record and replays, or Tournament stats to see how everyone performed.",
        icon: buttonIcons.Playoffs,
      },
    ];
    const dialog = node("dialog", "sim-guide");
    dialog.setAttribute("aria-labelledby", "sim-guide-title");
    dialog.setAttribute("aria-describedby", "sim-guide-description");
    const content = node("div", "sim-guide-content");
    let page = 0;
    function renderPage() {
      const { title, text, icon } = pages[page];
      const mark = controlIcon(icon);
      mark.classList.add("sim-guide-mark");
      const heading = node("h2", "", title);
      heading.id = "sim-guide-title";
      heading.tabIndex = -1;
      heading.autofocus = true;
      const description = node("p", "", text);
      description.id = "sim-guide-description";
      const actions = node("div", "sim-guide-actions");
      actions.append(button("Skip guide", () => dialog.close(), "sim-button sim-guide-skip"));
      if (page > 0) actions.append(button("Back", () => { page--; renderPage(); }));
      actions.append(page === pages.length - 1
        ? button("Start drafting", () => dialog.close("draft"), "sim-button sim-primary", playIcon)
        : button("Next", () => { page++; renderPage(); }, "sim-button sim-primary", "M5 12h14m-6-6 6 6-6 6"));
      content.replaceChildren(mark, node("p", "eyebrow", `How to play · ${page + 1} of ${pages.length}`),
        heading, description, actions);
      if (dialog.open) heading.focus();
    }
    dialog.append(content);
    dialog.addEventListener("close", () => {
      dialog.remove();
      if (location.hash === "#simulator") {
        const draftHeading = root.querySelector(".sim-draft section h2");
        (dialog.returnValue === "draft" && draftHeading ? draftHeading : guideHelp)
          .focus({ preventScroll: true });
      }
    }, { once: true });
    renderPage();
    document.body.append(dialog);
    dialog.showModal();
    guideSeen = true;
    try { localStorage.setItem(guideKey, "seen"); } catch {}
  }

  function fetchCatalog() {
    if (catalog) return Promise.resolve(catalog);
    if (!catalogPromise) {
      catalogPromise = getJson("/api/simulator").then((data) => {
        catalog = data;
        return data;
      }).catch((error) => {
        catalogPromise = null;
        throw error;
      });
    }
    return catalogPromise;
  }

  async function openSimulator() {
    if (catalog || loading) return;
    loading = true;
    loadingPanel("Loading historical rosters and map compositions…");
    try {
      catalog = await fetchCatalog();
      await reset();
    } catch (error) {
      catalog = null;
      const status = node("p", "sim-panel sim-status", error.message);
      status.setAttribute("role", "alert");
      root.replaceChildren(status, button("Try again", openSimulator));
    } finally {
      loading = false;
    }
  }

  async function reset() {
    draft.length = 0;
    choiceHistory.length = 0;
    run = next = selectedReplay = null;
    tab = "Groups";
    await prepareChoices();
  }

  function imageLoads(url) {
    if (!imageChecks.has(url)) imageChecks.set(url, new Promise((resolve) => {
      const image = new Image();
      image.referrerPolicy = "no-referrer";
      const finish = (loaded) => {
        window.clearTimeout(timeout);
        image.onload = image.onerror = null;
        resolve(loaded);
      };
      const timeout = window.setTimeout(() => finish(false), 7000);
      image.onload = () => finish(image.naturalWidth > 0);
      image.onerror = () => finish(false);
      image.src = url;
    }));
    return imageChecks.get(url);
  }

  async function usableImage(sources) {
    for (const source of sources) {
      const url = safeImageUrl(source);
      if (url && await imageLoads(url)) return [url];
    }
    return [];
  }

  function spinner() {
    const icon = node("span", "sim-spinner");
    icon.setAttribute("aria-hidden", "true");
    return icon;
  }

  function loadingStatus(text, className = "sim-status") {
    const status = node("p", className);
    status.setAttribute("role", "status");
    const message = node("span", "", text);
    status.append(spinner(), message);
    return { status, message };
  }

  function loadingPanel(text) {
    root.replaceChildren(loadingStatus(text, "sim-panel sim-status").status);
  }

  async function prepareChoices(focus = false) {
    const role = model.roles[draft.length];
    choices = role ? model.offers(catalog, role, draft) : [];
    renderDraft(focus);
  }

  const ROLE_CODE = {
    Duelist: "DUE",
    Controller: "CON",
    Initiator: "INI",
    Sentinel: "SEN",
    Flex: "FLX",
  };
  const TIER_LABEL = {
    icon: "Champions Icon",
    masters: "Masters Rare",
    gold: "Tier-1 Gold",
    silver: "Challenger",
  };

  function roleIconSpan(role) {
    const key = String(role || "").trim().toLowerCase();
    if (!["duelist", "controller", "initiator", "sentinel", "flex"].includes(key)) return null;
    const icon = node("span", "role-icon");
    icon.style.setProperty("--role-image", `url("/assets/roles/${key}.svg")`);
    icon.setAttribute("aria-hidden", "true");
    return icon;
  }

  function cardData(person) {
    const skill = Number(person.skill ?? 0.92);
    const ovr = person.ovr ?? Math.round(Math.max(70, Math.min(97, 70 + (skill - 0.76) * (27 / 0.43))));
    const tier = person.tier || (ovr >= 91 ? "icon" : ovr >= 85 ? "masters" : ovr >= 79 ? "gold" : "silver");
    const scale = (value, lo, hi, outLo = 58, outHi = 98, fallback = 75) => {
      if (value == null) return fallback;
      const ratio = Math.max(0, Math.min(1, (Number(value) - lo) / (hi - lo)));
      return Math.round(outLo + ratio * (outHi - outLo));
    };
    const isIgl = Boolean(person.is_igl);
    const fallbackIgl = isIgl
      ? Math.min(98, Math.max(76, scale(person.rating, 0.75, 1.30, 76, 95)))
      : scale(person.rating, 0.72, 1.28, 48, 66, 56);
    const rawSubs = person.substats;
    const substats = rawSubs ? {
      ...rawSubs,
      STG: rawSubs.STG ?? rawSubs.STAGE ?? rawSubs.INT ?? rawSubs.OPN ?? (
        person.intl_maps
          ? scale(person.intl_rating ?? person.rating, 0.78, 1.24, 62, 96)
          : 60
      ),
      IGL: rawSubs.IGL ?? rawSubs.TAC ?? fallbackIgl,
    } : {
      FRG: scale(person.acs, 155, 272),
      AIM: Math.round(0.45 * scale(person.hs_pct, 16, 38, 60, 98) + 0.55 * scale(person.kd, 0.72, 1.42)),
      STG: person.intl_maps
        ? scale(person.intl_rating ?? person.rating, 0.78, 1.24, 62, 96)
        : 60,
      SUP: scale(person.rating, 0.78, 1.28, 62, 94),
      CON: scale(person.rating, 0.75, 1.31, 60, 96),
      IGL: fallbackIgl,
    };
    return {
      ovr,
      tier,
      substats,
      isIgl,
      iglScore: person.igl_score ?? (isIgl ? Math.max(76, substats.IGL) : null),
    };
  }

  function cardTooltip(person, meta) {
    const subs = ["FRG", "AIM", "STG", "SUP", "CON", "IGL"]
      .map((key) => `${key} ${meta.substats[key] ?? "--"}`).join(" · ");
    return `${meta.ovr} OVR (${TIER_LABEL[meta.tier] || ""}) · ${subs}`;
  }

  function teamIgl(roster) {
    if (!roster?.length) return null;
    return roster.reduce((best, player) => {
      if (!best) return player;
      const a = cardData(player);
      const b = cardData(best);
      if (a.substats.IGL !== b.substats.IGL) return a.substats.IGL > b.substats.IGL ? player : best;
      return a.ovr > b.ovr ? player : best;
    }, null);
  }

  function renderMiniRosterCard(person, subtitleNode, isTeamIgl = false) {
    const meta = cardData(person);
    const card = node("div", "fut-roster-card");
    card.dataset.tier = meta.tier;
    card.title = cardTooltip(person, meta);

    const ovr = node("span", "fut-roster-ovr", String(meta.ovr));
    ovr.dataset.tier = meta.tier;

    const item = node("div", "sim-identity");
    addImage(item, person.image, "sim-avatar", "");
    const text = node("div");
    const heading = node("div", "fut-slot-heading");
    heading.append(node("strong", "", person.name));
    if (isTeamIgl) {
      const iglChip = node("span", "fut-mini-igl", "IGL");
      iglChip.title = `Team IGL · IGL ${meta.substats.IGL}`;
      heading.append(iglChip);
    }
    const detail = node("small");
    detail.append(subtitleNode);
    text.append(heading, detail);
    item.append(text);

    card.append(ovr, item);
    return card;
  }

  function teamRating(team) {
    const roster = team?.roster || [];
    if (!roster.length) return null;
    const avg = Math.round(roster.reduce((sum, p) => sum + cardData(p).ovr, 0) / roster.length);
    const tier = avg >= 91 ? "icon" : avg >= 85 ? "masters" : avg >= 79 ? "gold" : "silver";
    return { avg, tier, igl: teamIgl(roster) };
  }

  function identity(person, label, showCardMeta = false) {
    const item = node("div", "sim-identity");
    addImage(item, person.image, "sim-avatar", "");
    const text = node("div");
    const heading = node("div", "fut-slot-heading");
    heading.append(node("strong", "", person.name));
    if (showCardMeta) {
      const meta = cardData(person);
      const ovrPill = node("span", "fut-mini-ovr", String(meta.ovr));
      ovrPill.dataset.tier = meta.tier;
      heading.append(ovrPill);
      if (meta.isIgl) {
        const iglChip = node("span", "fut-mini-igl", "IGL");
        iglChip.title = `Primary team IGL · Calling ${meta.iglScore}`;
        heading.append(iglChip);
      }
    }
    const detail = node("small");
    detail.append(label);
    text.append(heading, detail);
    item.append(text);
    return item;
  }

  function squadSummary() {
    const summary = node("div", "fut-squad-summary");
    const ovrValues = draft.map((person) => cardData(person).ovr);
    const avgOvr = ovrValues.length
      ? Math.round(ovrValues.reduce((sum, val) => sum + val, 0) / ovrValues.length)
      : null;
    const ovrBox = node("div", "fut-squad-stat");
    ovrBox.append(
      node("small", "", "Squad OVR"),
      node("strong", "", avgOvr != null ? String(avgOvr) : "--"),
    );

    const leader = teamIgl(draft);
    const iglBox = node("div", "fut-squad-stat");
    const iglValue = node(
      "span",
      `fut-squad-igl${leader ? " is-active" : ""}`,
      leader ? `${leader.name} · ${cardData(leader).substats.IGL}` : "--",
    );
    iglValue.title = "Team shotcaller (highest IGL stat on roster)";
    iglBox.append(node("small", "", "Team IGL"), iglValue);
    summary.append(ovrBox, iglBox);
    return summary;
  }

  function draftRoster() {
    const list = node("ol", "sim-draft-roster");
    const igl = teamIgl(draft);
    model.roles.forEach((role, index) => {
      const item = node("li");
      const label = node("small");
      label.append(roleBadge(role));
      item.append(label);
      if (draft[index]) {
        const person = draft[index];
        item.append(renderMiniRosterCard(person, [person.year, person.team].filter(Boolean).join(" · "), person === igl));
      } else {
        item.append(node("span", "sim-empty", index === draft.length ? "Selecting now" : "Open slot"));
      }
      list.append(item);
    });
    return list;
  }

  const CARD_TIERS = [
    { key: "icon", label: "Champions Icon", range: "91–97 OVR" },
    { key: "masters", label: "Masters Rare", range: "85–90 OVR" },
    { key: "gold", label: "Tier-1 Gold", range: "79–84 OVR" },
    { key: "silver", label: "Challenger", range: "70–78 OVR" },
  ];

  function renderFifaCard(person, activeRole, onPick, { lazy = false } = {}) {
    const { ovr, tier, substats, isIgl, iglScore } = cardData(person);
    const roleCode = ROLE_CODE[person.role] || "FLX";
    const host = onPick
      ? button("", onPick, "fut-card-btn")
      : node("article", "fut-card-btn is-static");
    host.dataset.tier = tier;
    host.setAttribute("aria-label", [
      person.name,
      `${ovr} OVR`,
      TIER_LABEL[tier] || "Card",
      person.role,
      person.team,
      person.year,
      isIgl ? `Primary IGL ${substats.IGL}` : `IGL ${substats.IGL}`,
    ].filter(Boolean).join(", "));

    const card = node("div", "fut-card");
    const top = node("div", "fut-top");

    const rail = node("div", "fut-rail");
    const roleTag = node("span", "fut-role");
    const roleIcon = roleIconSpan(person.role);
    if (roleIcon) roleTag.append(roleIcon);
    roleTag.append(roleCode);
    roleTag.title = person.role || "Flex";

    rail.append(
      node("span", "fut-ovr", String(ovr)),
      roleTag,
      node("span", "fut-rail-rule"),
    );

    const club = node("div", "fut-club");
    if (person.team_logo?.length) {
      addImage(club, person.team_logo, "fut-club-logo", person.team || "");
    } else if (person.team) {
      club.append(node("span", "fut-club-fallback", person.team.slice(0, 3).toUpperCase()));
    }
    rail.append(club);

    if (person.year) {
      rail.append(node("span", "fut-season", `'${String(person.year).slice(-2)}`));
    }
    if (isIgl) {
      const iglBadge = node("span", "fut-igl-badge", "IGL");
      iglBadge.title = `Primary team IGL · Calling ${iglScore}`;
      rail.append(iglBadge);
    }

    const portraitWrap = node("div", "fut-portrait-wrap");
    addImage(portraitWrap, person.image, "fut-portrait", "");
    top.append(rail, portraitWrap);

    const nameplate = node("div", "fut-nameplate");
    nameplate.append(node("strong", "fut-name", person.name));
    const subtitle = [person.team, (activeRole === "Flex" || !onPick) ? person.role : null].filter(Boolean).join(" · ");
    if (subtitle) nameplate.append(node("small", "fut-team-line", subtitle));

    const stats = node("div", "fut-stats");
    const rawDetail = [
      person.acs != null ? `${Math.round(person.acs)} ACS` : null,
      person.adr != null ? `${Math.round(person.adr)} ADR` : null,
      person.hs_pct != null ? `${Math.round(person.hs_pct)}% HS` : null,
      person.kd != null ? `${Number(person.kd).toFixed(2)} K/D` : null,
      person.kast != null ? `${Math.round(person.kast)}% KAST` : null,
      person.win_rate != null ? `${Math.round(person.win_rate)}% WR` : null,
    ].filter(Boolean).join(" · ");
    if (rawDetail) stats.title = rawDetail;

    const addStatColumn = (keys) => {
      const col = node("div", "fut-stat-col");
      for (const key of keys) {
        const val = substats[key] ?? 75;
        const row = node("div", `fut-stat-row${val >= 90 ? " is-elite" : ""}`);
        if (key === "FRG") {
          row.title = `Fragging (${val}) — ACS & ADR combat output`;
        } else if (key === "AIM") {
          row.title = `Aim (${val}) — Headshot % & K/D efficiency`;
        } else if (key === "STG") {
          row.title = person.intl_maps > 0
            ? `Big Stage / International (${val}) — ${person.intl_rating != null ? `${Number(person.intl_rating).toFixed(2)} rating across ` : ""}${person.intl_maps} Masters/Champions maps`
            : `Big Stage / International (${val}) — No international Masters/Champions maps this season`;
        } else if (key === "SUP") {
          row.title = `Support (${val}) — Assists per round & KAST`;
        } else if (key === "CON") {
          row.title = `Consistency (${val}) — KAST, survival & match rating`;
        } else if (key === "IGL") {
          row.title = isIgl
            ? `Primary team IGL (${val}) — calls rounds, tempo, and mid-round adaptations`
            : `Support/listener calling (${val}) under team's primary IGL`;
        }
        row.append(node("span", "fut-stat-val", String(val)), node("span", "fut-stat-key", key));
        col.append(row);
      }
      return col;
    };
    stats.append(addStatColumn(["FRG", "AIM", "STG"]), addStatColumn(["SUP", "CON", "IGL"]));

    const footer = node("div", "fut-footer");
    const agentsRow = node("div", "fut-footer-agents");
    const topAgents = (person.agents || []).filter((id) => catalog.agents?.[id]?.image).slice(0, 3);
    for (const id of topAgents) {
      const agent = catalog.agents[id];
      const wrap = node("span");
      wrap.title = agent.name;
      addImage(wrap, agent.image, "agent-portrait", agent.name);
      agentsRow.append(wrap);
    }
    const tierTag = node("span", "fut-tier-tag", TIER_LABEL[tier] || "");
    footer.append(agentsRow, tierTag);

    card.append(top, nameplate, stats, footer);
    if (lazy) {
      card.querySelectorAll("img").forEach((img) => {
        img.loading = "lazy";
        img.decoding = "async";
      });
    }
    host.append(card);
    return host;
  }

  function regionPicker() {
    const picker = node("div", "sim-region-picker");
    const label = node("p", "", "Represent a region");
    const choices = node("div", "sim-region-options");
    choices.setAttribute("role", "group");
    choices.setAttribute("aria-label", label.textContent);
    for (const name of catalog.regions) {
      const choice = button(name, () => {
        region = name;
        for (const option of choices.children) {
          option.setAttribute("aria-pressed", String(option === choice));
        }
      }, "sim-button sim-region-button");
      choice.setAttribute("aria-pressed", String(name === region));
      const logo = node("img");
      logo.src = getRegion(name).logo;
      logo.alt = "";
      choice.prepend(logo);
      choices.append(choice);
    }
    picker.append(label, choices);
    return picker;
  }

  function undoPick() {
    if (!draft.length) return;
    draft.pop();
    const role = model.roles[draft.length];
    const previous = choiceHistory.pop();
    choices = previous?.length ? previous : (role ? model.offers(catalog, role, draft) : []);
    renderDraft(true);
  }

  function renderDraft(focus = false) {
    const role = model.roles[draft.length];
    const layout = node("div", "sim-draft");
    const lineup = node("aside", "sim-panel");
    lineup.append(node("h2", "", "Your lineup"), squadSummary(), draftRoster());
    const main = node("section", "sim-panel");
    const heading = node("h2");
    heading.append(role ? roleBadge(role, `Choose your ${role.toLowerCase()}`) : "Enter Champions");
    heading.tabIndex = -1;
    main.append(node("p", "eyebrow", role ? `Draft pick ${draft.length + 1} of 5` : "Lineup complete"), heading);
    if (role) {
      const options = node("div", "sim-options");
      for (const person of choices) {
        options.append(renderFifaCard(person, role, () => {
          choiceHistory.push([...choices]);
          draft.push(person);
          if (draft.length === 1) preloadTacticalMaps();
          prepareChoices(true);
        }));
      }
      main.append(options);
      if (!choices.length) main.append(node("p", "sim-muted", "No options available for this slot."));
      if (role === "Flex") main.append(node("p", "sim-muted", "Any player role can fill the flex slot."));
    } else {
      main.append(regionPicker(), button("Start tournament", start, "sim-button sim-primary"));
    }
    if (draft.length || (!choices.length && role)) {
      const actions = node("div", "sim-draft-actions");
      if (draft.length) {
        actions.append(button("Undo last pick", undoPick, "sim-button", "M9 14L4 9l5-5 M4 9h10.5a5.5 5.5 0 0 1 0 11H11"));
      }
      actions.append(button("Restart draft", reset, "sim-button sim-ghost"));
      main.append(actions);
    }
    layout.append(lineup, main);
    root.replaceChildren(layout);
    if (focus) heading.focus({ preventScroll: true });
  }

  async function start() {
    loadingPanel("Drawing bracket and simulating group stage with trained bots…");
    try {
      await preloadTacticalMaps();
      run = model.create(catalog, draft, region);
      groupName = run.groups.find((group) => group.teams.includes(model.userId)).name;
      next = await model.advanceTactical(catalog, run, simulateTournamentMap);
      renderRun();
    } catch (error) {
      run = null;
      renderDraft();
      const status = node("p", "sim-status", error.message);
      status.setAttribute("role", "alert");
      root.prepend(status);
    }
  }

  function teamIdentity(team, extra = "") {
    const item = node("div", "sim-team");
    if (!team) {
      item.append(node("span", "sim-empty", "TBD"));
      return item;
    }
    addImage(item, team.logo, "sim-team-logo", "");
    const text = node("div");
    const heading = node("div", "fut-slot-heading");
    heading.append(node("strong", "", team.name));
    const rating = teamRating(team);
    if (rating) {
      const ovrPill = node("span", "fut-mini-ovr fut-team-ovr", `${rating.avg} OVR`);
      ovrPill.dataset.tier = rating.tier;
      heading.append(ovrPill);
    }
    text.append(heading);
    const detail = [team.year, team.region, extra].filter(Boolean).join(" · ");
    if (detail) text.append(node("small", "", detail));
    item.append(text);
    return item;
  }

  function rosterPanel(team, label) {
    const panel = node("aside", "sim-panel sim-lineup");
    panel.append(node("h2", "", label), teamIdentity(team));
    if (!team) return panel;
    const list = node("ul", "sim-roster-list");
    const igl = teamIgl(team.roster);
    for (const person of team.roster) {
      const item = node("li");
      const roleLabel = roleBadge(person.slot || person.role);
      if (person.year) roleLabel.append(` · ${person.year}`);
      item.append(renderMiniRosterCard(person, roleLabel, person === igl));
      list.append(item);
    }
    panel.append(list);
    return panel;
  }

  function renderRun(animateProgress = false) {
    const progress = node("section", "sim-panel sim-progress");
    const userRecord = record(model.userId).join("–");
    const status = node("div");
    status.append(node("h2", "", run.results.GF ? "Tournament complete" : next?.title || "Tournament progress"),
      node("p", "sim-muted", `Your series record ${userRecord}`));
    progress.append(status);
    if (next && !playing) progress.append(button("Play next series", playNext, "sim-button sim-primary"));
    if (!playing) progress.append(button("New draft", reset, "sim-button sim-ghost"));

    const nav = node("nav", "sim-tabs");
    nav.setAttribute("aria-label", "Simulator views");
    for (const name of ["Groups", "Playoffs", "Match", "Team stats", "Tournament stats"]) {
      const item = button(name, () => { tab = name; renderRun(); });
      item.disabled = playing;
      if (name === tab) item.setAttribute("aria-current", "page");
      nav.append(item);
    }
    const viewingReplay = tab === "Match" && !playing && selectedReplay;
    const active = viewingReplay
      ? selectedReplay.result.sides
      : (next ? model.sidesFor(run, next) : selectedReplay?.result.sides);
    const opponent = active?.includes(model.userId)
      ? active.find((id) => id !== model.userId)
      : active?.[1];
    const right = rosterPanel(run.teams[opponent], "Opponent");
    const center = node("section", "sim-panel sim-center");
    if (tab === "Groups") renderGroups(center);
    if (tab === "Playoffs") renderPlayoffs(center);
    if (tab === "Match") {
      if (selectedReplay && !playing) {
        const { fixture, result } = selectedReplay;
        center.append(node("h2", "", fixture.title), seriesHeadline(result), mapOrder(result.order));
        result.maps.forEach((map) => center.append(mapCard(map, result)));
      } else if (!playing) {
        center.append(node("p", "sim-muted", "Play your next series to see the map draw and agent picks."));
      }
    }
    if (tab === "Team stats") renderRecap(center);
    if (tab === "Tournament stats") {
      center.append(node("h2", "", "Tournament player stats"),
        statsTable(model.standings(Object.values(run.results))));
    }

    const layout = node("div", "sim-layout");
    layout.append(rosterPanel(run.teams[model.userId], "Your team"), center, right);
    root.replaceChildren(progress);
    const last = lastUserFixture();
    if (last && !playing) root.append(bracketProgress(last, animateProgress));
    if (run.results.GF) root.append(championPanel());
    root.append(nav, layout);
    return center;
  }

  function lastUserFixture() {
    return [...run.groups.flatMap((group) => group.fixtures), ...run.playoffs]
      .findLast((fixture) => run.results[fixture.id]?.sides.includes(model.userId));
  }

  function bracketProgress(last, animate) {
    const won = run.results[last.id].winner === model.userId;
    const stage = (fixture) => fixture.id === "GF" ? "Championship"
      : !run.playoffs.includes(fixture) ? `Group ${fixture.id[0]}`
      : fixture.id.startsWith("U") ? "Upper bracket" : "Lower bracket";
    const destination = next?.title ?? (last.id === "GF" && won ? "Champions" : "Run ended");
    const caption = next ? stage(next) : last.id === "GF" && !won ? "Runner-up"
      : last.id === "GF" ? "Tournament winner" : "Eliminated";
    const panel = node("section", "sim-panel sim-bracket-progress");
    if (animate) panel.classList.add("sim-bracket-progress-enter");
    const heading = node("h2", "", "Bracket progress");
    heading.tabIndex = -1;
    const route = node("div", "sim-progress-route");
    const finished = node("div", "sim-progress-step");
    finished.append(node("small", "", `${stage(last)} · ${won ? "Won" : "Lost"}`), node("strong", "", last.title));
    const connector = node("span", "sim-progress-connector");
    connector.setAttribute("aria-hidden", "true");
    const upcoming = node("div", "sim-progress-step sim-progress-destination");
    upcoming.append(node("small", "", caption), node("strong", "", destination));
    route.append(finished, connector, upcoming);
    const bracketFixture = next || last;
    const view = run.playoffs.includes(bracketFixture) ? "Playoffs" : "Groups";
    const open = button("View bracket", () => {
      tab = view;
      if (view === "Groups") groupName = bracketFixture.id[0];
      renderRun();
      const bracketHeading = root.querySelector(".sim-center h2");
      bracketHeading.tabIndex = -1;
      bracketHeading.focus();
    }, "sim-button", buttonIcons[view]);
    panel.append(heading, route, open);
    return panel;
  }

  function championPanel() {
    const result = run.results.GF;
    const banner = node("section", "sim-champion sim-panel");
    const title = node("div");
    const finalScore = [...result.score].sort((a, b) => b - a).join("–");
    title.append(node("p", "eyebrow", "Champions winner"), teamIdentity(run.teams[result.winner], finalScore));
    const mvp = model.standings([result]).find((row) => row.team === result.winner);
    const player = node("div");
    player.append(node("p", "eyebrow", "Finals MVP"), identity(mvp.player, `${mvp.kills}/${mvp.deaths}/${mvp.assists} K/D/A · ${mvp.rating.toFixed(2)} rating · ${Math.round(mvp.acs)} ACS`, true));
    const label = result.winner === model.userId ? "View champions" : "View tournament result";
    banner.append(title, player, button(label, () => showChampions(false), "sim-button sim-cta", buttonIcons["View champions"]),
      button("Team stats", () => { tab = "Team stats"; renderRun(); }, "sim-button sim-ghost"));
    return banner;
  }

  function showChampions(celebrate) {
    if (document.querySelector(".sim-victory[open]")) return;
    const final = run.results.GF;
    const champion = run.teams[final.winner];
    const userWon = final.winner === model.userId;
    const mvp = model.standings([final]).find((row) => row.team === final.winner);
    const dialog = node("dialog", "sim-victory");
    dialog.setAttribute("aria-labelledby", "sim-victory-title");
    const content = node("div", "sim-victory-content");
    const close = button("Close", () => dialog.close(), "sim-button sim-victory-close");
    const last = lastUserFixture();
    const title = node("h2", "", userWon ? "Your team wins Champions"
      : last.id === "GF" ? "Your team finishes runner-up" : "Your team was eliminated");
    title.id = "sim-victory-title";
    content.append(close, node("p", "eyebrow", "Tournament result"), title);
    const summary = node("div", "sim-outcome-grid");
    if (!userWon) {
      const exit = node("section", "sim-outcome-card");
      const lastResult = run.results[last.id];
      const [left, right] = sideOrder(lastResult);
      exit.append(node("h3", "", "Your final series"), seriesScore(lastResult),
        node("p", "sim-muted", `${last.title} · Lost ${lastResult.score[left]}–${lastResult.score[right]}`));
      summary.append(exit);
    }
    const winner = node("section", "sim-outcome-card sim-outcome-winner");
    winner.append(node("h3", "", "Champions winner"),
      teamIdentity(champion, [...final.score].sort((a, b) => b - a).join("–")));
    summary.append(winner);
    content.append(summary);

    const portrait = node("div", "sim-victory-mvp");
    const frame = node("div", "sim-victory-portrait");
    const crown = node("span", "sim-victory-crown", "👑");
    crown.setAttribute("aria-hidden", "true");
    frame.append(crown);
    addImage(frame, mvp.player.image, "sim-victory-photo", mvp.player.name);
    const player = node("div");
    player.append(node("p", "eyebrow", "Finals MVP"), node("h3", "", mvp.player.name),
      node("p", "sim-muted", `${mvp.kills}/${mvp.deaths}/${mvp.assists} K/D/A · ${mvp.rating.toFixed(2)} rating · ${Math.round(mvp.acs)} ACS`));
    portrait.append(frame, player);
    content.append(portrait);

    const roster = node("ul", "sim-victory-roster");
    for (const player of champion.roster) {
      const entry = node("li");
      const label = roleBadge(player.slot || player.role);
      if (player.year) label.append(` · ${player.year}`);
      entry.append(identity(player, label));
      roster.append(entry);
    }
    content.append(node("h3", "", "Winning roster"), roster);
    dialog.append(content);
    if (celebrate && userWon) {
      const effects = node("div", "sim-fireworks");
      effects.setAttribute("aria-hidden", "true");
      for (const [index, [x, y]] of [[16, 31], [77, 18], [60, 70], [24, 80], [88, 55]].entries()) {
        const burst = node("div", "sim-burst");
        burst.style.cssText = `--x:${x}%;--y:${y}%;--delay:${index * 280}ms`;
        for (let ray = 0; ray < 12; ray++) {
          const spark = node("i");
          spark.style.setProperty("--angle", `${ray * 30}deg`);
          burst.append(spark);
        }
        effects.append(burst);
      }
      dialog.append(effects);
    }
    dialog.addEventListener("close", () => dialog.remove(), { once: true });
    document.body.append(dialog);
    dialog.showModal();
  }

  function matchCard(match) {
    const result = run.results[match.id];
    const sides = model.sidesFor(run, match);
    const card = node("div", "sim-bracket-match");
    if (next?.id === match.id) card.classList.add("sim-bracket-next");
    const header = result
      ? button(match.title, () => {
        selectedReplay = { fixture: match, result };
        tab = "Match";
        renderRun();
      }, "sim-fixture-link", playIcon)
      : node("p", "sim-fixture-label", match.title);
    card.append(header);
    sides.forEach((id, index) => {
      const row = node("div", "sim-fixture-team");
      if (id && id === result?.winner) row.classList.add("sim-fixture-winner");
      row.append(teamIdentity(run.teams[id]), node("b", "", result ? result.score[index] : "–"));
      card.append(row);
    });
    return card;
  }

  function drawBracket(container, matches, positions, columns, rows) {
    const scroll = node("div", "sim-bracket-scroll");
    scroll.tabIndex = 0;
    scroll.setAttribute("aria-label", "Tournament bracket, scroll horizontally to see all rounds");
    const board = node("div", "sim-bracket");
    board.style.setProperty("--sim-cols", columns);
    board.style.setProperty("--sim-rows", rows);
    const canvas = node("canvas", "sim-bracket-lines");
    canvas.setAttribute("aria-hidden", "true");
    const mark = node("img", "sim-bracket-mark");
    mark.src = "/champions-mark.svg";
    mark.alt = "";
    mark.style.gridArea = columns === 3 ? "1 / 3 / span 2 / span 1" : "1 / 5 / span 3 / span 2";
    board.append(canvas, mark);
    const cards = new Map();
    for (const fixture of matches) {
      const card = matchCard(fixture);
      const [col, row] = positions[fixture.id];
      card.style.gridArea = `${row} / ${col} / span 2 / span 1`;
      cards.set(fixture.id, card);
      board.append(card);
    }
    scroll.append(board);
    container.append(scroll);
    window.requestAnimationFrame(() => {
      const origin = board.getBoundingClientRect();
      if (!origin.width || !canvas.isConnected) return;
      const ratio = window.devicePixelRatio || 1;
      canvas.width = Math.round(origin.width * ratio);
      canvas.height = Math.round(origin.height * ratio);
      const context = canvas.getContext("2d");
      context.scale(ratio, ratio);
      context.strokeStyle = "#75664c";
      context.lineWidth = 1;
      for (const match of matches) {
        const end = cards.get(match.id).getBoundingClientRect();
        for (const [index, side] of match.sides.entries()) {
          if (!cards.has(side.id)) continue;
          const start = cards.get(side.id).getBoundingClientRect();
          const x1 = start.right - origin.left;
          const x2 = end.left - origin.left;
          const y1 = start.top - origin.top + start.height / 2;
          const y2 = end.top - origin.top + end.height * (index ? 0.72 : 0.38);
          if (x1 >= x2) continue;
          const middle = x1 + Math.min(18, (x2 - x1) / 2);
          context.setLineDash(side.winner ? [] : [3, 3]);
          context.beginPath();
          context.moveTo(x1, y1);
          context.lineTo(middle, y1);
          context.lineTo(middle, y2);
          context.lineTo(x2, y2);
          context.stroke();
        }
      }
    });
  }

  function renderGroups(center) {
    const selector = node("div", "sim-tabs");
    for (const group of run.groups) {
      const item = button(`Group ${group.name}`, () => { groupName = group.name; renderRun(); }, "sim-button", groupIcon);
      item.setAttribute("aria-pressed", String(group.name === groupName));
      selector.append(item);
    }
    center.append(node("h2", "", "Group stage"), selector);
    const group = run.groups.find((entry) => entry.name === groupName);
    const positions = [[1, 1], [1, 4], [2, 1], [2, 4], [3, 3]];
    drawBracket(center, group.fixtures, Object.fromEntries(group.fixtures.map((fixture, i) =>
      [fixture.id, positions[i]])), 3, 5);
    const qualified = [run.results[`${groupName}W`]?.winner, run.results[`${groupName}D`]?.winner].filter(Boolean);
    if (qualified.length) {
      const line = node("p", "sim-muted", `Qualified · ${qualified.map((id) => run.teams[id].name).join(", ")}`);
      center.append(line);
    }
  }

  function renderPlayoffs(center) {
    center.append(node("h2", "", "Playoff bracket"), node("p", "sim-muted", "Upper bracket above · Lower bracket below"));
    drawBracket(center, run.playoffs, {
      U1: [1, 1], U2: [1, 3], U3: [1, 5], U4: [1, 7],
      U5: [2, 2], U6: [2, 6], U7: [3, 4], GF: [6, 7],
      L1: [2, 10], L2: [2, 12], L3: [3, 10], L4: [3, 12],
      L5: [4, 11], L6: [5, 11],
    }, 6, 13);
  }

  function sideOrder(result) {
    return result.sides[1] === model.userId ? [1, 0] : [0, 1];
  }

  function seriesScore(result) {
    const [left, right] = sideOrder(result);
    const score = node("div", "sim-series-score");
    score.append(teamIdentity(run.teams[result.sides[left]]),
      node("strong", "", `${result.score[left]}–${result.score[right]}`),
      teamIdentity(run.teams[result.sides[right]]));
    return score;
  }

  function seriesHeadline(result) {
    const header = node("div", "sim-result-heading");
    const mvp = model.standings([result])[0];
    const highlight = node("div", "sim-match-mvp");
    highlight.append(node("p", "eyebrow", "Match MVP"),
      identity(mvp.player, `${mvp.rating.toFixed(2)} rating · ${mvp.kills}/${mvp.deaths}/${mvp.assists} K/D/A`));
    header.append(seriesScore(result), highlight);
    return header;
  }

  function agentIcons(lines) {
    const icons = node("div", "sim-agent-icons");
    for (const { player, agent } of lines) {
      const entry = catalog.agents[agent];
      const portrait = node("span", "sim-agent-player");
      portrait.title = `${player.name} · ${entry.name}`;
      addImage(portrait, player.image, "sim-map-player", player.name);
      addImage(portrait, entry.image, "agent-portrait", entry.name);
      icons.append(portrait);
    }
    return icons;
  }

  function mapScore(map, result) {
    const score = node("div", "sim-map-score");
    const [left, right] = sideOrder(result);
    addImage(score, run.teams[result.sides[left]].logo, "sim-map-logo", run.teams[result.sides[left]].name);
    score.append(node("strong", "", `${map.rounds[left]}–${map.rounds[right]}`));
    addImage(score, run.teams[result.sides[right]].logo, "sim-map-logo", run.teams[result.sides[right]].name);
    return score;
  }

  const mapImage = (name) => `/vct-images/maps/${name.toLowerCase()}.jpg`;

  function mapOrder(order) {
    const list = node("ol", "sim-map-order");
    list.setAttribute("aria-label", "Map order");
    for (const name of order) {
      const item = node("li", "sim-map-preview");
      const image = node("img");
      image.src = mapImage(name);
      image.alt = "";
      item.append(image, node("span", "", name));
      list.append(item);
    }
    return list;
  }

  function makeRadar(map, result, exit, live = false) {
    return ChampionsRadar.create({
      map, teams: result.sides.map((id) => run.teams[id]), order: sideOrder(result),
      agents: catalog.agents, node, button, addImage, teamIdentity, controlIcon, exit, live,
    });
  }

  async function watchRounds(map, result) {
    if (!map.replays && map.setup) {
      try {
        map = await simulateTournamentMap(map.setup, result.sides.map(id => run.teams[id]), { replay: true });
      } catch (error) {
        const dialog = node("dialog");
        dialog.append(node("p", "", error.message), button("Close", () => dialog.close()));
        dialog.addEventListener("close", () => dialog.remove(), { once: true });
        document.body.append(dialog);
        dialog.showModal();
        return;
      }
    }
    const dialog = node("dialog", "sim-radar-dialog");
    const radar = makeRadar(map, result, () => dialog.close());
    radar.heading.id = "sim-radar-title";
    dialog.setAttribute("aria-labelledby", radar.heading.id);
    const close = button("Close", () => dialog.close());
    dialog.append(close, radar.panel);
    dialog.addEventListener("close", () => {
      radar.dispose();
      dialog.remove();
    }, { once: true });
    document.body.append(dialog);
    dialog.showModal();
    radar.heading.focus();
  }

  function mapCard(map, result) {
    const card = node("article", "sim-map");
    card.style.setProperty("--sim-map-image", `url("${mapImage(map.name)}")`);
    const line = node("div", "sim-map-line");
    const [left, right] = sideOrder(result);
    line.append(agentIcons(map.stats[left]), mapScore(map, result), agentIcons(map.stats[right]));
    card.append(node("h3", "", map.name), line);
    if (map.scenes.length) {
      const list = node("ul", "sim-highlights");
      for (const scene of map.scenes) list.append(node("li", "", scene));
      card.append(list);
    }
    const actions = node("div", "sim-map-actions");
    actions.append(button("Watch rounds", () => watchRounds(map, result), "sim-button", playIcon));
    card.append(actions);
    return card;
  }

  const tacticalMaps = new Map();
  function loadTacticalMap(name) {
    if (!tacticalMaps.has(name)) {
      const suffix = name === "Sunset" ? "" : `-${name.toLowerCase()}`;
      const image = new Image();
      image.src = `/vct-images/radar/${name.toLowerCase()}.png`;
      const load = Promise.all([image.decode(), getJson(`/assets/skirmish-weights${suffix}.json?v=champions3`)])
        .then(([, policyBundle]) => ({
          terrain: ChampionsRadar.routePlanner(image, name),
          policyBundle,
          policy: SkirmishPolicy.load(policyBundle),
        }));
      tacticalMaps.set(name, load);
      load.catch(() => tacticalMaps.delete(name));
    }
    return tacticalMaps.get(name);
  }

  function preloadTacticalMaps(names = catalog?.maps || []) {
    return Promise.allSettled(names.map((name) => loadTacticalMap(name)));
  }

  async function simulateTournamentMap(setup, teams, { replay = false, progress } = {}) {
    const options = await loadTacticalMap(setup.name);
    if (!replay) await pause(0);
    let stepCount = 0;
    const yieldRound = replay
      ? () => (++stepCount % 6 === 0 ? pause(0) : Promise.resolve())
      : async () => {};
    const map = await SkirmishSim.play({
      ...setup, ...options, agentCatalog: catalog.agents,
      tournamentTeams: teams, progress, yieldRound,
    });
    if (replay) return map;
    return { name: map.name, rounds: map.rounds, timeline: map.timeline.map(({ kills }) => ({ kills })) };
  }

  async function playNext() {
    if (playing || !next) return;
    const fixture = next;
    playing = true;
    tab = "Match";
    const center = renderRun();
    const { status, message } = loadingStatus("Preparing tactical playback…");
    center.append(node("h2", "", fixture.title), status);
    try {
      await preloadTacticalMaps();
      const result = await model.playTactical(catalog, run, fixture, (setup, teams) =>
        simulateTournamentMap(setup, teams, { replay: true,
          progress: (round) => { message.textContent = `${setup.name} · Simulating round ${round}…`; } }));
      center.append(mapOrder(result.order));
      status.remove();
      const playback = node("div", "sim-match-playback");
      center.append(playback);
      for (const [index, map] of result.maps.entries()) {
        const action = await new Promise((resolve) => {
          const radar = makeRadar(map, result, resolve, true);
          playback.replaceChildren(radar.panel);
          radar.panel.scrollIntoView({ block: "start", behavior: "smooth" });
          if (location.hash === "#simulator") radar.heading.focus({ preventScroll: true });
        });
        if (action === "series") break;
        if (action === "skip" || index === result.maps.length - 1) continue;
        await new Promise((resolve) => {
          const card = mapCard(map, result);
          const nextMap = button("Next map", () => resolve(), "sim-button sim-primary", playIcon);
          card.querySelector(".sim-map-actions").append(nextMap);
          playback.replaceChildren(card);
          if (location.hash === "#simulator") nextMap.focus({ preventScroll: true });
        });
      }
      run.results[fixture.id] = result;
      selectedReplay = { fixture, result };
      loadingPanel("Simulating the other fixtures…");
      next = await model.advanceTactical(catalog, run, simulateTournamentMap);
      playing = false;
      renderRun(true);
      if (location.hash === "#simulator") {
        const progressHeading = root.querySelector(".sim-bracket-progress h2");
        progressHeading.focus({ preventScroll: true });
        progressHeading.closest("section").scrollIntoView({ block: "nearest" });
      }
      if (run.results.GF) {
        const completedRun = run;
        await pause(700);
        if (run === completedRun && location.hash === "#simulator") showChampions(true);
      }
    } catch (error) {
      playing = false;
      const panel = renderRun();
      panel.prepend(node("p", "sim-status", error.message));
    }
  }

  function renderRecap(center) {
    const fixtures = [...run.groups.flatMap((group) => group.fixtures), ...run.playoffs];
    const played = fixtures.filter((match) => run.results[match.id]?.sides.includes(model.userId));
    const results = played.map((match) => run.results[match.id]);
    center.append(node("h2", "", "Team stats"),
      node("p", "sim-muted", `Series record ${record(model.userId).join("–")}`));
    if (!played.length) {
      center.append(node("p", "sim-muted", "Your results will appear after the first series."));
      return;
    }
    const list = node("ul", "sim-results-list");
    for (const fixture of played) {
      const result = run.results[fixture.id];
      const entry = node("li");
      const replay = button("", () => {
        selectedReplay = { fixture, result };
        tab = "Match";
        renderRun();
      });
      const label = node("span", "sim-recap-label", fixture.title);
      label.prepend(controlIcon(playIcon));
      replay.append(label, seriesScore(result));
      entry.append(replay);
      list.append(entry);
    }
    center.append(list, statsTable(model.standings(results).filter((row) => row.team === model.userId)));
  }

  function statsTable(rows) {
    const scroll = node("div", "sim-stats-scroll");
    const table = node("table", "sim-stats");
    const header = table.createTHead().insertRow();
    for (const label of ["#", "Player", "Team", "Maps", "Rating", "ACS", "K/D/A", "Agents"]) {
      const cell = node("th", "", label);
      cell.scope = "col";
      header.append(cell);
    }
    const body = table.createTBody();
    rows.forEach((row, index) => {
      const line = body.insertRow();
      if (row.team === model.userId) line.className = "sim-user-stat";
      line.insertCell().textContent = index + 1;
      line.insertCell().append(identity(row.player, String(row.player.year), true));
      line.insertCell().append(teamIdentity(run.teams[row.team]));
      for (const value of [row.maps, row.rating.toFixed(2), Math.round(row.acs), `${row.kills}/${row.deaths}/${row.assists}`]) {
        line.insertCell().textContent = value;
      }
      const icons = node("div", "sim-agent-icons");
      for (const [agent, maps] of row.agents.slice(0, 3)) {
        const icon = node("span");
        icon.title = `${catalog.agents[agent].name} · ${maps} maps`;
        addImage(icon, catalog.agents[agent].image, "agent-portrait", icon.title);
        icons.append(icon);
      }
      line.insertCell().append(icons);
    });
    scroll.append(table);
    return scroll;
  }

  async function showPlayerCards() {
    if (document.querySelector(".sim-cards-dialog[open]")) return;
    const dialog = node("dialog", "sim-cards-dialog");
    dialog.setAttribute("aria-labelledby", "sim-cards-title");

    const top = node("header", "sim-cards-top");
    const titleRow = node("div", "sim-cards-title-row");
    const title = node("h2", "", "Player cards");
    title.id = "sim-cards-title";
    const totalBadge = node("span", "sim-cards-count", "Loading…");
    const close = button("Close", () => dialog.close(), "sim-button sim-ghost", buttonIcons.Close);
    titleRow.append(title, totalBadge, close);

    const tierBar = node("div", "sim-cards-tiers");
    tierBar.setAttribute("role", "group");
    tierBar.setAttribute("aria-label", "Filter by card tier");

    const filterRow = node("div", "sim-cards-controls");
    const searchInput = node("input", "sim-cards-search");
    searchInput.type = "search";
    searchInput.placeholder = "Search player or team…";
    searchInput.setAttribute("aria-label", "Search player or team");

    const roleSelect = node("select");
    roleSelect.setAttribute("aria-label", "Filter by role");
    roleSelect.add(new Option("All roles", ""));
    for (const roleName of model.roles) roleSelect.add(new Option(roleName, roleName));

    const seasonSelect = node("select");
    seasonSelect.setAttribute("aria-label", "Filter by season");
    seasonSelect.add(new Option("All seasons", ""));

    const iglOnlyBtn = button("IGLs only", () => {
      iglOnly = !iglOnly;
      iglOnlyBtn.setAttribute("aria-pressed", String(iglOnly));
      renderGallery(true);
    }, "sim-button sim-cards-igl-toggle");
    iglOnlyBtn.setAttribute("aria-pressed", "false");

    filterRow.append(searchInput, roleSelect, seasonSelect, iglOnlyBtn);
    top.append(titleRow, tierBar, filterRow);

    const galleryBody = node("div", "sim-cards-body");
    galleryBody.append(loadingStatus("Loading player cards…", "sim-status").status);
    dialog.append(top, galleryBody);
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) dialog.close();
    });
    dialog.addEventListener("close", () => {
      dialog.remove();
      if (cardsOpen && location.hash === "#simulator") cardsOpen.focus({ preventScroll: true });
    }, { once: true });
    document.body.append(dialog);
    dialog.showModal();

    let activeTier = "all";
    let iglOnly = false;
    const limits = new Map();

    let data;
    try {
      data = await fetchCatalog();
    } catch (error) {
      totalBadge.textContent = "Unavailable";
      galleryBody.replaceChildren(node("p", "sim-muted", error.message));
      return;
    }

    const sortedPlayers = [...data.players].sort((a, b) => {
      const ca = cardData(a);
      const cb = cardData(b);
      return cb.ovr - ca.ovr || Number(b.skill) - Number(a.skill) || a.name.localeCompare(b.name);
    });
    const years = [...new Set(sortedPlayers.map((p) => p.year).filter(Boolean))].sort((a, b) => b - a);
    for (const yr of years) seasonSelect.add(new Option(String(yr), String(yr)));

    const resetLimits = () => {
      const initial = activeTier === "all" ? 48 : 80;
      for (const tier of CARD_TIERS) limits.set(tier.key, initial);
    };

    const renderGallery = (reset = false) => {
      if (reset) resetLimits();
      const query = searchInput.value.trim().toLowerCase();
      const roleFilter = roleSelect.value;
      const yearFilter = seasonSelect.value ? Number(seasonSelect.value) : null;

      const baseMatches = sortedPlayers.filter((person) => {
        if (roleFilter && person.role !== roleFilter) return false;
        if (yearFilter && person.year !== yearFilter) return false;
        if (iglOnly && !person.is_igl) return false;
        if (query && !person.name.toLowerCase().includes(query) && !person.team.toLowerCase().includes(query)) {
          return false;
        }
        return true;
      });

      const grouped = new Map(CARD_TIERS.map((tier) => [tier.key, []]));
      for (const person of baseMatches) {
        const key = cardData(person).tier;
        if (grouped.has(key)) grouped.get(key).push(person);
      }

      const visibleTotal = activeTier === "all"
        ? baseMatches.length
        : (grouped.get(activeTier)?.length || 0);
      totalBadge.textContent = `${visibleTotal.toLocaleString()} card${visibleTotal === 1 ? "" : "s"}`;

      const tierButtons = [
        { key: "all", label: `All tiers (${baseMatches.length})` },
        ...CARD_TIERS.map((tier) => ({
          key: tier.key,
          label: `${tier.label} (${grouped.get(tier.key).length})`,
        })),
      ];
      tierBar.replaceChildren(...tierButtons.map(({ key, label: text }) => {
        const btn = button(text, () => {
          activeTier = key;
          renderGallery(true);
        }, "sim-button sim-tier-tab");
        if (key !== "all") btn.dataset.tier = key;
        btn.setAttribute("aria-pressed", String(activeTier === key));
        return btn;
      }));

      const sections = [];
      for (const tier of CARD_TIERS) {
        if (activeTier !== "all" && activeTier !== tier.key) continue;
        const list = grouped.get(tier.key);
        if (!list.length) continue;

        const section = node("section", "sim-cards-section");
        section.dataset.tier = tier.key;
        const head = node("header", "sim-cards-section-head");
        head.dataset.tier = tier.key;
        const headingWrap = node("div", "sim-cards-section-title");
        headingWrap.append(
          node("h3", "", tier.label),
          node("span", "sim-cards-range", tier.range),
        );
        head.append(headingWrap, node("span", "sim-cards-section-count", `${list.length} cards`));

        const limit = limits.get(tier.key) || 48;
        const shown = list.slice(0, limit);
        const grid = node("div", "sim-cards-grid");
        grid.append(...shown.map((person) => renderFifaCard(person, null, null, { lazy: true })));
        section.append(head, grid);

        if (list.length > shown.length) {
          const remaining = list.length - shown.length;
          const moreBar = node("div", "sim-cards-more");
          moreBar.append(
            button(`Show +${Math.min(80, remaining)} more`, () => {
              limits.set(tier.key, limit + 80);
              renderGallery(false);
            }, "sim-button"),
            button(`Show all (${list.length})`, () => {
              limits.set(tier.key, list.length);
              renderGallery(false);
            }, "sim-button sim-ghost"),
          );
          section.append(moreBar);
        }
        sections.push(section);
      }

      if (!sections.length) {
        galleryBody.replaceChildren(node("p", "sim-muted", "No player cards match the current filters."));
      } else {
        galleryBody.replaceChildren(...sections);
      }
      if (reset) galleryBody.scrollTop = 0;
    };

    searchInput.addEventListener("input", () => renderGallery(true));
    roleSelect.addEventListener("change", () => renderGallery(true));
    seasonSelect.addEventListener("change", () => renderGallery(true));
    renderGallery(true);
  }

  if (cardsOpen) {
    cardsOpen.prepend(controlIcon("M5 4h11v14H5z M9 2h10v14"));
    cardsOpen.addEventListener("click", showPlayerCards);
  }
  guideHelp.prepend(controlIcon("M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z M9.1 9a3 3 0 1 1 4.5 2.6c-1.1.7-1.6 1.3-1.6 2.4m0 3h.01"));
  guideHelp.addEventListener("click", showGuide);
  const lab = document.querySelector("#skirmish-workspace");
  let labMounted = false;
  function openLab() {
    if (!lab || labMounted) return;
    mountLab();
    labMounted = true;
  }

  function labDraft(names, start) {
    const lineups = [["jett", "sova", "killjoy", "omen", "kayo"], ["raze", "fade", "cypher", "clove", "skye"]];
    const panel = node("section", "skirmish-draft");
    panel.append(node("h3", "", "Agent draft"),
      node("p", "sim-muted", "Pick five agents per team. Your picks determine who enters, who supports, and which abilities each team can buy."));
    const teams = node("div", "skirmish-draft-teams");
    panel.append(teams);

    const picker = node("dialog", "sim-radar-dialog skirmish-agent-picker");
    const header = node("header", "skirmish-picker-header");
    const title = node("h3");
    title.id = "skirmish-picker-title";
    picker.setAttribute("aria-labelledby", title.id);
    header.append(title, button("Close", () => picker.close()));
    const search = node("input");
    search.type = "search";
    search.placeholder = "Search agents";
    search.setAttribute("aria-label", "Search agents");
    const options = node("div", "skirmish-agent-options");
    picker.append(header, search, options);
    panel.append(picker);

    let agentCatalog, sortedAgents, selected;
    const agentTile = (tile, agent) => {
      const { name, image } = agentCatalog[agent];
      tile.replaceChildren();
      addImage(tile, image, "agent-portrait", "");
      tile.append(node("span", "", name));
      tile.title = [agentCatalog[agent].role, ...(ChampionsAbilityCatalog[agent] || []).map(ability => ability.name)].join(" · ");
    };
    const fillSlot = (tile, side, index) => {
      const agent = lineups[side][index];
      agentTile(tile, agent);
      tile.setAttribute("aria-label", `${names[side]} bot ${index + 1}, ${agentCatalog[agent].name}. Change agent`);
    };
    function renderOptions() {
      const { side, index, tile } = selected;
      const query = search.value.trim().toLowerCase();
      const choices = sortedAgents.filter(([, agent]) => agent.name.toLowerCase().includes(query));
      options.replaceChildren(...choices.map(([agent]) => {
        const option = button("", () => {
          lineups[side][index] = agent;
          fillSlot(tile, side, index);
          picker.close();
        }, "sim-button skirmish-agent-tile");
        agentTile(option, agent);
        option.disabled = lineups[side].some((pick, slot) => slot !== index && pick === agent);
        option.setAttribute("aria-pressed", String(lineups[side][index] === agent));
        return option;
      }));
      if (!choices.length) options.append(node("p", "sim-muted", "No matching agents."));
    }
    search.addEventListener("input", renderOptions);

    async function loadAgents() {
      const loading = node("p", "sim-muted", "Loading agent portraits…");
      loading.setAttribute("role", "status");
      teams.replaceChildren(loading);
      start.disabled = true;
      try {
        const catalog = await getJson("/vct-images/agents/catalog.json");
        sortedAgents = Object.entries(catalog).filter(([, agent]) => agent.image)
          .sort(([, a], [, b]) => a.name.localeCompare(b.name));
        agentCatalog = Object.fromEntries(sortedAgents);
        if (sortedAgents.length < 5) throw new Error("Agent portraits are unavailable.");
        teams.replaceChildren(...lineups.map((lineup, side) => {
          const group = node("section", `skirmish-draft-team skirmish-draft-team-${side}`);
          const slots = node("div", "skirmish-draft-slots");
          lineup.forEach((agent, index) => {
            if (!agentCatalog[agent]) lineup[index] = sortedAgents.find(([id]) => !lineup.includes(id))[0];
            const tile = button("", () => {
              selected = { side, index, tile };
              title.textContent = `Choose an agent for ${names[side]} bot ${index + 1}`;
              search.value = "";
              renderOptions();
              picker.showModal();
              search.focus();
            }, "sim-button skirmish-agent-tile");
            fillSlot(tile, side, index);
            slots.append(tile);
          });
          group.append(node("h4", "", names[side]), slots);
          return group;
        }));
        start.disabled = false;
      } catch {
        teams.replaceChildren(node("p", "sim-muted", "Agent portraits could not be loaded."),
          button("Retry", loadAgents));
      }
    }
    loadAgents();
    return { panel, lineups, get agents() { return agentCatalog; } };
  }

  function mountLab() {
    const { maps, teams, agents, attackPlans, defensePlans } = SkirmishSim;
    const names = teams.map(({ name }) => name);
    const setup = node("form", "skirmish-setup");
    const controls = node("div", "sim-panel skirmish-controls");
    const settings = node("div", "skirmish-settings");
    const labelControl = (text, control) => {
      const label = node("label", "", text);
      label.append(control);
      return label;
    };
    const seedInput = node("input");
    seedInput.type = "number";
    seedInput.min = "1";
    seedInput.max = "4294967295";
    seedInput.required = true;
    const randomizeSeed = () => { seedInput.value = String(crypto.getRandomValues(new Uint32Array(1))[0] || 1); };
    randomizeSeed();
    const start = node("button", "sim-button sim-primary skirmish-launch", "Simulate map");
    start.type = "submit";
    start.prepend(controlIcon(playIcon));
    const agentDraft = labDraft(names, start);
    const seedHint = node("small", "sim-muted skirmish-seed-hint", "Keep the same seed and setup to reproduce a match.");
    seedHint.id = "skirmish-seed-hint";
    seedInput.setAttribute("aria-describedby", seedHint.id);
    const seedGroup = node("div", "skirmish-seed-group");
    const seedButton = button("New seed", randomizeSeed, "sim-button", restartIcon);
    seedGroup.append(labelControl("Replay seed", seedInput), seedButton);
    const planSelect = (plans) => {
      const select = node("select");
      select.add(new Option("Vary by round", ""));
      plans.forEach((plan) => select.add(new Option(plan)));
      return select;
    };
    const mapSelect = node("select");
    maps.forEach((name) => mapSelect.add(new Option(name)));
    mapSelect.value = "Sunset";
    const attackPlan = planSelect(attackPlans(mapSelect.value));
    const defensePlan = planSelect(defensePlans);
    settings.append(labelControl("Map", mapSelect), labelControl("Attack plan", attackPlan),
      labelControl("Defense plan", defensePlan), seedGroup);
    const actions = node("div", "skirmish-actions");
    actions.append(seedHint, start);
    controls.append(node("h2", "", "Match setup"), settings, agentDraft.panel, actions);
    const status = node("p", "sim-muted");
    status.setAttribute("role", "status");
    const training = node("details", "sim-panel skirmish-training");
    const trainingBody = node("div");
    training.append(node("summary", "", "Model training progress"), trainingBody);
    let loadedProgress;
    async function getPolicies(name) {
      const suffix = name === "Sunset" ? "" : `-${name.toLowerCase()}`;
      const response = await fetch(`/assets/skirmish-weights${suffix}.json?v=7`, { cache: "no-store" });
      if (!response.ok) throw new Error("The trained bot policies could not be loaded.");
      return SkirmishPolicy.load(await response.json());
    }
    function showTraining(bundle) {
      const { episodes, sweeps, counts, map, sites, tactics } = bundle.training;
      trainingBody.replaceChildren(node("p", "",
        `${map} ${sites.join(" + ")} · ${episodes.toLocaleString()} training rounds · ${sweeps} passes · ${bundle.id}`));
      if (bundle.training.utility) {
        const section = node("section", "skirmish-training-team");
        section.append(node("h3", "", "Ability decisions"));
        for (const [side, result] of Object.entries(bundle.training.utility.evaluation)) {
          const shift = bundle.utilityTiming[side];
          const pace = shift < 0 ? "earlier casts" : shift > 0 ? "later casts" : "playbook timing";
          const priority = { "entry edge": "target the entry edge", connector: "target the site connector", nearby: "favor a nearby caster", role: "favor the assigned role", playbook: "follow the playbook order" };
          section.append(node("p", "", [
            side === "attack" ? "Attack" : "Defense", pace, priority[bundle.castPreference?.[side]] || priority.playbook,
            result.heldOut.wins + "/" + result.heldOut.rounds + " test rounds won (baseline " + result.baseline.wins + ")"
          ].join(" · ")));
          if (result.heldOut.enemiesInScan != null) {
            const stats = result.heldOut;
            section.append(node("small", "sim-muted", [
              stats.enemiesBlinded + " enemy blinds", stats.alliesBlinded + " friendly blinds",
              stats.enemiesInScan + " enemies in recon scans", stats.blockedMovementTicks + " movement ticks denied"
            ].join(" / ")));
          }
        }
        trainingBody.append(section);
      }
      for (const [side, slots] of counts.entries()) {
        const section = node("section", "skirmish-training-team");
        section.append(node("h3", "", names[side]));
        const updates = node("ol");
        for (const { accepted, trials: attempts } of slots) {
          updates.append(node("li", "", `${accepted} of ${attempts} weight changes kept`));
        }
        section.append(updates);
        trainingBody.append(section);
      }
      function bestTactics(choices) {
        const entries = Object.entries(choices);
        const bestRate = Math.max(...entries.map(([, result]) => result.wins / result.rounds));
        return entries.filter(([, result]) => result.wins / result.rounds === bestRate)
          .map(([name, result]) => `${name} (${result.wins}/${result.rounds})`).join(", ");
      }
      for (const [site, results] of Object.entries(tactics)) {
        trainingBody.append(node("p", "",
          `Site ${site} · Attack: ${bestTactics(results.attack)} · Defense: ${bestTactics(results.defense)}`));
      }
      trainingBody.append(node("p", "sim-muted", "Tactics were tested on separate seeds. Results describe the simulator."));
      loadedProgress = map;
    }
    async function loadProgress() {
      const name = mapSelect.value;
      if (!training.open || loadedProgress === name) return;
      loadedProgress = null;
      trainingBody.replaceChildren(node("p", "sim-muted", "Loading training results…"));
      try {
        const bundle = await getPolicies(name);
        if (mapSelect.value === name) showTraining(bundle);
      } catch (error) {
        if (mapSelect.value === name) trainingBody.replaceChildren(node("p", "sim-muted", error.message));
      }
    }
    training.addEventListener("toggle", loadProgress);
    mapSelect.addEventListener("change", () => {
      attackPlan.replaceChildren(...planSelect(attackPlans(mapSelect.value)).options);
      loadProgress();
    });
    setup.append(controls, training, status);
    const output = node("div", "sim-match-playback");
    lab.replaceChildren(setup, output);
    let active;
    setup.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (start.disabled) return;
      const name = mapSelect.value;
      const lineups = agentDraft.lineups.map((lineup) => [...lineup]);
      const inputs = [mapSelect, seedInput, seedButton, attackPlan, defensePlan, start];
      inputs.forEach((input) => { input.disabled = true; });
      agentDraft.panel.inert = true;
      active?.dispose();
      output.replaceChildren();
      status.textContent = "Loading the map radar…";
      try {
        const image = new Image();
        image.src = `/vct-images/radar/${name.toLowerCase()}.png`;
        await image.decode();
        const policyBundle = await getPolicies(name);
        showTraining(policyBundle);
        const map = await SkirmishSim.play({
          name, terrain: ChampionsRadar.routePlanner(image, name), seed: Number(seedInput.value),
          tactics: { attack: attackPlan.value, defense: defensePlan.value },
          policyBundle, draft: lineups, agentCatalog: agentDraft.agents,
          progress: (round) => { status.textContent = `Simulated round ${round}…`; },
          yieldRound: () => pause(0),
        });
        function replay() {
          active?.dispose();
          active = ChampionsRadar.create({
            map, teams, agents: { ...agents, ...agentDraft.agents }, order: [0, 1], node, button, addImage, controlIcon, live: false,
            teamIdentity: (team) => node("strong", "", team.name),
            exit: result,
          });
          output.replaceChildren(active.panel);
          active.heading.focus();
        }
        function result() {
          const panel = node("section", "sim-panel");
          const [blue, red] = map.rounds;
          const winner = blue === red ? "Draw" : `${names[blue > red ? 0 : 1]} win`;
          panel.append(node("h2", "", `${map.name} · ${blue}–${red}`), node("p", "", winner),
            button("Replay map", replay), button("Download simulation JSON", () => {
              const url = URL.createObjectURL(new Blob([JSON.stringify(SkirmishSim.trainingLog(map))], { type: "application/json" }));
              const link = node("a");
              link.href = url;
              link.download = `vct-${map.name.toLowerCase()}-${map.seed}.json`;
              link.click();
              setTimeout(() => URL.revokeObjectURL(url), 1000);
            }));
          output.replaceChildren(panel);
          panel.querySelector("button").focus();
        }
        replay();
        status.textContent = "Map ready. Use the radar controls to play, scrub, or view the result.";
      } catch (error) {
        status.textContent = error.message;
      } finally {
        inputs.forEach((input) => { input.disabled = false; });
        agentDraft.panel.inert = false;
      }
    });
  }

  document.addEventListener("skirmish:open", openLab);
  if (location.hash === "#skirmish") openLab();
  function enterSimulator() {
    if (!guideSeen) showGuide();
    if (catalog && run && !playing) renderRun();
    else openSimulator();
  }
  document.addEventListener("simulator:open", enterSimulator);
  const warmCatalog = () => { fetchCatalog().catch(() => {}); };
  document.querySelectorAll('a[data-view-target="simulator"]').forEach((link) => {
    link.addEventListener("pointerenter", warmCatalog, { once: true });
    link.addEventListener("focus", warmCatalog, { once: true });
  });
  if (location.hash === "#simulator") {
    enterSimulator();
  } else if (typeof window.requestIdleCallback === "function") {
    window.requestIdleCallback(warmCatalog, { timeout: 2500 });
  } else {
    window.setTimeout(warmCatalog, 1500);
  }
})();
