"""Historical roster and map inputs for the fictional Champions simulator."""

from collections import Counter, defaultdict
from pathlib import Path
import re
from urllib.parse import urlsplit

from src.analytics.roles import agent_catalog, agent_profile
from src.db.database import connect


REGIONS = ("Americas", "EMEA", "Pacific", "China")
MAP_NAMES = ("Abyss", "Ascent", "Bind", "Breeze", "Corrode", "Fracture", "Haven",
             "Icebox", "Lotus", "Pearl", "Split", "Summit", "Sunset")
STATIC = Path(__file__).resolve().parents[1] / "web" / "static"


def territory(title, region):
    title = title.lower()
    if region in REGIONS:
        return region
    if re.search(r"\bchina\b", title):
        return "China"
    if re.search(r"americas?|\b(?:br|na)\b|latam|brazil", title):
        return "Americas"
    if re.search(r"emea|europe|turkey|türkiye|\bcis\b", title):
        return "EMEA"
    if re.search(r"pacific|oceania|japan|korea|asia|thailand|vietnam|philippines|indonesia|taiwan|malaysia|singapore", title):
        return "Pacific"
    return None


def _bundled_assets(subdir):
    """Map numeric entity IDs to bundled image paths under static/assets/<subdir>."""
    root = STATIC / "assets" / subdir
    found = {}
    if not root.is_dir():
        return found
    for entry in sorted(root.iterdir()):
        if not entry.is_file():
            continue
        prefix, sep, _ = entry.name.partition("_")
        if sep and prefix.isdigit():
            found.setdefault(int(prefix), f"/assets/{subdir}/{entry.name}")
    return found


def _media(local, url, bundled=None, valid_assets=None):
    sources = []
    for candidate in (local, bundled):
        if candidate and candidate.startswith("/assets/") and candidate not in sources:
            if valid_assets is not None:
                if candidate in valid_assets:
                    sources.append(candidate)
                    break
            else:
                target = (STATIC / candidate.lstrip("/")).resolve()
                if target.is_relative_to(STATIC / "assets") and target.is_file():
                    sources.append(candidate)
                    break
    if url:
        parsed = urlsplit(url)
        supported = parsed.hostname in {"vlr.gg", "www.vlr.gg", "owcdn.net"} or (
            parsed.hostname == "static.lolesports.com" and parsed.path.startswith("/players/")
        )
        if parsed.scheme == "https" and supported and not re.search(r"/(?:sil|vlr)\.png$", parsed.path, re.I):
            sources.append(url)
    return sources


def _skill(rating, acs, maps):
    rating = float(rating) if rating is not None else 1.0
    acs = float(acs) if acs is not None else 205.0
    reliability = maps / (maps + 15)
    return round(max(0.7, min(1.35, 1 + reliability * (0.7 * (rating - 1) + 0.3 * (acs / 205 - 1)))), 4)


KNOWN_IGLS = frozenset({
    "boaster", "finesse", "saadhak", "johnqt", "valyn", "boostio", "munchkin", "stax",
    "kingg", "boo", "nobody", "ange1", "nats", "redgar", "berlin", "haodong",
    "mako", "shahzam", "vanity", "zellsis", "crazyguy", "jamppi", "scream",
    "koldamenta", "mixwell", "bonecold", "dephh", "runi", "stellar", "nature",
    "flyuh", "rossy", "klaus", "magnum", "cender", "nukkye", "nzr", "murizzz",
    "xand", "v1nny", "adverso", "crws", "jessievash", "benkai", "fl1pzjder",
    "xcurrate", "laz", "crow", "zest", "peri", "nephh", "biank", "yosemite",
    "flex1n", "sscary", "ethan", "mitch", "khalil", "ex6tenz", "sh1n", "kyu",
    "verno", "f0rsaken", "mrfalin", "rhyme", "cloud", "melser", "ptc", "vora",
    "kr1stal", "siufatbb", "coconut", "artzin", "krostaly", "avez", "darker",
    "wsleo", "rb", "ayrin", "enzo", "blazek1ng",
})

TEAM_YEAR_IGLS = {
    ("acend", 2021): "bonecold",
    ("cloud9", 2021): "vanity",
    ("crazy raccoon", 2021): "munchkin",
    ("envy", 2021): "finesse",
    ("fnatic", 2021): "boaster",
    ("full sense", 2021): "ptc",
    ("furia", 2021): "nzr",
    ("gambit esports", 2021): "redgar",
    ("keyd stars", 2021): "murizzz",
    ("krü esports", 2021): "klaus",
    ("sentinels", 2021): "shahzam",
    ("team liquid", 2021): "scream",
    ("team secret", 2021): "jessievash",
    ("team vikings", 2021): "saadhak",
    ("vision strikers", 2021): "stax",
    ("x10 esports", 2021): "crws",
    ("100 thieves", 2022): "stellar",
    ("boom esports", 2022): "fl1pzjder",
    ("edward gaming", 2022): "haodong",
    ("fnatic", 2022): "boaster",
    ("funplus phoenix", 2022): "ange1",
    ("furia", 2022): "nzr",
    ("kiwoom drx", 2022): "stax",
    ("krü esports", 2022): "klaus",
    ("leviatán", 2022): "kingg",
    ("loud", 2022): "saadhak",
    ("optic gaming", 2022): "finesse",
    ("paper rex", 2022): "benkai",
    ("team liquid", 2022): "scream",
    ("xerxia esports", 2022): "crws",
    ("xset", 2022): "dephh",
    ("zeta division", 2022): "laz",
    ("bilibili gaming", 2023): "biank",
    ("edward gaming", 2023): "haodong",
    ("evil geniuses", 2023): "boostio",
    ("fnatic", 2023): "boaster",
    ("funplus phoenix", 2023): "berlin",
    ("fut esports", 2023): "mrfalin",
    ("giants gaming", 2023): "rhyme",
    ("kiwoom drx", 2023): "stax",
    ("krü esports", 2023): "klaus",
    ("loud", 2023): "saadhak",
    ("natus vincere", 2023): "ange1",
    ("nrg", 2023): "finesse",
    ("paper rex", 2023): "f0rsaken",
    ("t1", 2023): "munchkin",
    ("team liquid", 2023): "redgar",
    ("zeta division", 2023): "laz",
    ("bilibili gaming", 2024): "nephh",
    ("edward gaming", 2024): "nobody",
    ("fnatic", 2024): "boaster",
    ("funplus phoenix", 2024): "berlin",
    ("fut esports", 2024): "mrfalin",
    ("g2 esports", 2024): "valyn",
    ("geng", 2024): "munchkin",
    ("kiwoom drx", 2024): "mako",
    ("krü esports", 2024): "melser",
    ("leviatán", 2024): "kingg",
    ("paper rex", 2024): "f0rsaken",
    ("sentinels", 2024): "johnqt",
    ("talon", 2024): "crws",
    ("team heretics", 2024): "boo",
    ("team vitality", 2024): "cender",
    ("trace esports", 2024): "biank",
    ("bilibili gaming", 2025): "nephh",
    ("dragon ranger gaming", 2025): "flex1n",
    ("edward gaming", 2025): "nobody",
    ("fnatic", 2025): "boaster",
    ("g2 esports", 2025): "valyn",
    ("giantx", 2025): "cloud",
    ("kiwoom drx", 2025): "mako",
    ("mibr", 2025): "verno",
    ("nrg", 2025): "ethan",
    ("paper rex", 2025): "f0rsaken",
    ("rex regum qeon", 2025): "crazyguy",
    ("sentinels", 2025): "johnqt",
    ("team heretics", 2025): "boo",
    ("team liquid", 2025): "nats",
    ("xi lai gaming", 2025): "coconut",
    ("100 thieves", 2026): "vora",
    ("edward gaming", 2026): "nobody",
    ("fut esports", 2026): "krostaly",
    ("g2 esports", 2026): "valyn",
    ("global esports", 2026): "kr1stal",
    ("jd gaming", 2026): "berlin",
    ("karmine corp", 2025): "saadhak",
    ("karmine corp", 2026): "avez",
    ("loud", 2026): "darker",
    ("nongshim redforce", 2026): "rb",
    ("nrg", 2025): "ethan",
    ("nrg", 2026): "ethan",
    ("paper rex", 2026): "f0rsaken",
    ("t1", 2025): "stax",
    ("t1", 2026): "munchkin",
    ("team liquid", 2026): "nats",
    ("team vitality", 2026): "jamppi",
    ("tyloo", 2026): "siufatbb",
    ("xi lai gaming", 2026): "wsleo",
}

TEAM_YEAR_SECONDARY_CALLERS = {
    ("cloud9", 2021): frozenset({"mitch", "xeta"}),
    ("envy", 2021): frozenset({"crashies", "marved"}),
    ("fnatic", 2021): frozenset({"magnum"}),
    ("gambit esports", 2021): frozenset({"nats", "chronicle"}),
    ("krü esports", 2021): frozenset({"mazino"}),
    ("sentinels", 2021): frozenset({"dapr"}),
    ("team vikings", 2021): frozenset({"sacy"}),
    ("vision strikers", 2021): frozenset({"mako"}),
    ("x10 esports", 2021): frozenset({"sscary"}),
    ("100 thieves", 2022): frozenset({"derrek", "bang"}),
    ("boom esports", 2022): frozenset({"blazek1ng"}),
    ("edward gaming", 2022): frozenset({"nobody", "chichoo"}),
    ("fnatic", 2022): frozenset({"enzo"}),
    ("funplus phoenix", 2022): frozenset({"shao", "suygetsu"}),
    ("kiwoom drx", 2022): frozenset({"mako", "zest"}),
    ("krü esports", 2022): frozenset({"mazino"}),
    ("leviatán", 2022): frozenset({"melser", "adverso"}),
    ("loud", 2022): frozenset({"sacy", "pancada"}),
    ("optic gaming", 2022): frozenset({"crashies", "marved"}),
    ("paper rex", 2022): frozenset({"f0rsaken", "d4v41", "mindfreak"}),
    ("team liquid", 2022): frozenset({"jamppi", "soulcas"}),
    ("xerxia esports", 2022): frozenset({"sscary"}),
    ("xset", 2022): frozenset({"ayrin", "bcj"}),
    ("zeta division", 2022): frozenset({"crow", "sugarz3ro"}),
    ("bilibili gaming", 2023): frozenset({"yosemite", "knight"}),
    ("edward gaming", 2023): frozenset({"nobody", "chichoo"}),
    ("evil geniuses", 2023): frozenset({"ethan", "c0m"}),
    ("fnatic", 2023): frozenset({"chronicle", "leo"}),
    ("funplus phoenix", 2023): frozenset({"aaaay"}),
    ("fut esports", 2023): frozenset({"qraxs", "atakaptan"}),
    ("giants gaming", 2023): frozenset({"cloud", "nukkye"}),
    ("kiwoom drx", 2023): frozenset({"mako", "zest"}),
    ("krü esports", 2023): frozenset({"melser"}),
    ("loud", 2023): frozenset({"cauanzin", "less"}),
    ("natus vincere", 2023): frozenset({"shao", "suygetsu"}),
    ("nrg", 2023): frozenset({"crashies", "s0m"}),
    ("paper rex", 2023): frozenset({"d4v41", "mindfreak"}),
    ("t1", 2023): frozenset({"xeta", "carpe"}),
    ("team liquid", 2023): frozenset({"nats", "jamppi"}),
    ("zeta division", 2023): frozenset({"crow", "sugarz3ro"}),
    ("bilibili gaming", 2024): frozenset({"flex1n", "knight"}),
    ("edward gaming", 2024): frozenset({"chichoo", "smoggy"}),
    ("fnatic", 2024): frozenset({"chronicle"}),
    ("funplus phoenix", 2024): frozenset({"aaaay", "autumn"}),
    ("fut esports", 2024): frozenset({"qraxs", "atakaptan"}),
    ("g2 esports", 2024): frozenset({"trent", "jonahp"}),
    ("geng", 2024): frozenset({"lakia", "karon"}),
    ("kiwoom drx", 2024): frozenset({"beyn"}),
    ("leviatán", 2024): frozenset({"c0m", "mazino"}),
    ("paper rex", 2024): frozenset({"d4v41", "mindfreak"}),
    ("sentinels", 2024): frozenset({"sacy", "zellsis"}),
    ("team heretics", 2024): frozenset({"riens", "wo0t"}),
    ("team vitality", 2024): frozenset({"sayf", "trexx"}),
    ("trace esports", 2024): frozenset({"heybay", "luok1ng"}),
    ("bilibili gaming", 2025): frozenset({"knight"}),
    ("dragon ranger gaming", 2025): frozenset({"nicc"}),
    ("edward gaming", 2025): frozenset({"chichoo", "smoggy"}),
    ("fnatic", 2025): frozenset({"chronicle", "crashies"}),
    ("g2 esports", 2025): frozenset({"trent", "jonahp", "leaf"}),
    ("kiwoom drx", 2025): frozenset({"beyn"}),
    ("mibr", 2025): frozenset({"artzin"}),
    ("nrg", 2025): frozenset({"s0m", "brawk"}),
    ("paper rex", 2025): frozenset({"d4v41", "patmen"}),
    ("rex regum qeon", 2025): frozenset({"xffero", "kushy"}),
    ("sentinels", 2025): frozenset({"zellsis", "bang"}),
    ("team heretics", 2025): frozenset({"riens", "wo0t"}),
    ("team liquid", 2025): frozenset({"patitek"}),
    ("xi lai gaming", 2025): frozenset({"happywei", "viva"}),
    ("100 thieves", 2026): frozenset({"bang", "asuna"}),
    ("edward gaming", 2026): frozenset({"chichoo", "smoggy"}),
    ("g2 esports", 2026): frozenset({"trent", "leaf"}),
    ("global esports", 2026): frozenset({"patmen"}),
    ("karmine corp", 2026): frozenset({"suygetsu"}),
    ("nongshim redforce", 2026): frozenset({"francis"}),
    ("nrg", 2026): frozenset({"brawk", "skuba"}),
    ("paper rex", 2026): frozenset({"d4v41", "invy"}),
    ("t1", 2026): frozenset({"stax", "meteor"}),
    ("team liquid", 2026): frozenset({"trexx"}),
    ("team vitality", 2026): frozenset({"chronicle"}),
    ("xi lai gaming", 2026): frozenset({"happywei", "lysoar"}),
}

KNOWN_SECONDARY_CALLERS = frozenset({
    "chronicle", "d4v41", "trent", "jonahp", "crashies", "sacy", "s0m", "riens",
    "c0m", "mazino", "chichoo", "lakia", "mindfreak", "shao", "leo", "marved",
    "patitek", "brawk", "bang", "invy", "patmen", "francis", "heybay", "knight",
    "qraxs", "crow", "sugarz3ro", "suygetsu", "derrek", "cauanzin", "xeta", "dapr",
    "ayrin", "bcj", "sayf", "sheydos", "nukkye", "xffero", "viva", "happywei",
    "aaaay", "luok1ng", "nicc", "kushy", "smoggy", "zellsis", "beyn",
})


def _igl_likelihood(entry):
    """Score how likely a roster member is the primary IGL when unmapped."""
    role_weights = {
        "Controller": 1.6,
        "Initiator": 1.5,
        "Sentinel": 1.0,
        "Flex": 0.8,
        "Duelist": -2.5,
    }
    role_score = role_weights.get(entry.get("role"), 0.4)
    stability = min(entry.get("maps") or 0, 40) * 0.04
    apr = entry.get("apr")
    kast = entry.get("kast")
    fkpr = entry.get("fkpr")
    footprint = (
        (float(apr) if apr is not None else 0.25) * 4.0
        + ((float(kast) if kast is not None else 70.0) / 100.0) * 1.4
        - (float(fkpr) if fkpr is not None else 0.1) * 5.5
    )
    return role_score + stability + footprint


def _resolve_team_igls(entries):
    """Select exactly one primary IGL player_id per (year, team_id) roster."""
    by_team = defaultdict(list)
    for entry in entries:
        by_team[entry["year"], entry["team_id"]].append(entry)
    resolved = {}
    for (year, team_id), roster in by_team.items():
        if not roster:
            continue
        team_name = (roster[0].get("team") or "").strip().lower()
        target_handle = TEAM_YEAR_IGLS.get((team_name, year))
        chosen = None
        if target_handle:
            chosen = next((e for e in roster if (e.get("name") or "").strip().lower() == target_handle), None)
        if chosen is None:
            known = [e for e in roster if (e.get("name") or "").strip().lower() in KNOWN_IGLS]
            if known:
                chosen = max(
                    known,
                    key=lambda e: (
                        e.get("champs_maps") or 0,
                        e.get("maps") or 0,
                        0 if e.get("role") == "Duelist" else 1,
                        float(e.get("apr") or 0),
                    ),
                )
        if chosen is None:
            chosen = max(roster, key=_igl_likelihood)
        resolved[year, team_id] = chosen["pid"]
    return resolved


def _scale(value, low, high, out_low=58, out_high=98, default=75):
    """Linearly clamp value from [low, high] into [out_low, out_high]."""
    if value is None:
        return float(default)
    span = high - low
    if span <= 0:
        return float(default)
    ratio = max(0.0, min(1.0, (float(value) - low) / span))
    return out_low + ratio * (out_high - out_low)


ROLE_OVR_WEIGHTS = {
    "Duelist": {"FRG": 0.38, "AIM": 0.28, "STG": 0.18, "CON": 0.16},
    "Sentinel": {"CON": 0.28, "AIM": 0.26, "FRG": 0.22, "STG": 0.16, "SUP": 0.08},
    "Controller": {"SUP": 0.30, "CON": 0.28, "STG": 0.16, "AIM": 0.14, "FRG": 0.12},
    "Initiator": {"SUP": 0.30, "CON": 0.28, "STG": 0.16, "AIM": 0.14, "FRG": 0.12},
    "Flex": {"FRG": 0.22, "AIM": 0.20, "CON": 0.22, "SUP": 0.20, "STG": 0.16},
}


def _ovr_from_substats(substats, role, is_igl=False, power_score=None, intl_maps=0, is_secondary_caller=False):
    """Derive FIFA OVR (68-97) and tier directly from role-weighted substats."""
    weights = ROLE_OVR_WEIGHTS.get(role, ROLE_OVR_WEIGHTS["Flex"])
    base = sum(substats[key] * weight for key, weight in weights.items())
    if is_igl:
        base = 0.72 * base + 0.28 * substats["IGL"]
    elif is_secondary_caller and substats["IGL"] > base:
        base = 0.90 * base + 0.10 * substats["IGL"]
    rep = 0.0
    if power_score is not None and (intl_maps or 0) >= 4:
        rep = max(0.0, min(2.5, (float(power_score) - 73.0) / 6.0))
    ovr = int(round(max(68, min(97, base + rep))))
    ovr = min(ovr, max(substats.values()) + 1)
    if ovr >= 91:
        tier = "icon"
    elif ovr >= 85:
        tier = "masters"
    elif ovr >= 79:
        tier = "gold"
    else:
        tier = "silver"
    return ovr, tier


def _fifa_substats(metrics, is_igl, is_career_igl=False, is_secondary_caller=False):
    """Compute the 6 0-99 FIFA substats (STG big-stage & realistic co-IGL ratings)."""
    clamp_stat = lambda val: int(round(max(55, min(98, val))))
    acs = metrics.get("acs")
    adr = metrics.get("adr")
    hs_pct = metrics.get("hs_pct")
    kd = metrics.get("kd")
    apr = metrics.get("apr")
    kast = metrics.get("kast")
    dpr = metrics.get("dpr")
    rating = metrics.get("rating")
    win_rate = metrics.get("win_rate")
    close_wr = metrics.get("close_wr")
    intl_maps = metrics.get("intl_maps") or 0
    champs_maps = metrics.get("champs_maps") or 0
    intl_rating = metrics.get("intl_rating")
    intl_acs = metrics.get("intl_acs")
    intl_kast = metrics.get("intl_kast")
    intl_wins = metrics.get("intl_wins")
    distinct_maps = metrics.get("distinct_maps") or 0
    role = metrics.get("role")
    power_score = metrics.get("power_score")

    caliber = max(-7.0, min(5.0, ((float(power_score) if power_score is not None else 62.0) - 69.0) * 0.32))
    if not intl_maps:
        caliber -= 3.5

    frg = clamp_stat(0.55 * _scale(acs, 150, 260) + 0.45 * _scale(adr, 100, 165) + caliber)
    aim = clamp_stat(0.45 * _scale(hs_pct, 15, 36, 60, 98) + 0.55 * _scale(kd, 0.70, 1.36) + caliber)

    if not intl_maps:
        base_intl = 55.0 + 0.50 * _scale(rating, 0.80, 1.25, 0, 10, default=4)
        if power_score is not None:
            base_intl += max(-2.0, min(3.0, (float(power_score) - 65.0) * 0.15))
        intl_stat = int(round(max(55, min(63, base_intl))))
    else:
        im = float(intl_maps)
        eff_rating = ((float(intl_rating) * im) + (0.96 * 4.0)) / (im + 4.0) if intl_rating is not None else (
            ((float(rating) * im) + (0.96 * 4.0)) / (im + 4.0) if rating is not None else 0.96
        )
        eff_acs = ((float(intl_acs) * im) + (198.0 * 4.0)) / (im + 4.0) if intl_acs is not None else (
            ((float(acs) * im) + (198.0 * 4.0)) / (im + 4.0) if acs is not None else 198.0
        )
        eff_kast = ((float(intl_kast) * im) + (70.0 * 4.0)) / (im + 4.0) if intl_kast is not None else (
            ((float(kast) * im) + (70.0 * 4.0)) / (im + 4.0) if kast is not None else 70.0
        )
        eff_wr = (float(intl_wins) + 2.0) / (im + 4.0) if intl_wins is not None else (
            float(win_rate) if win_rate is not None else 0.50
        )
        perf = (
            0.48 * _scale(eff_rating, 0.78, 1.24, 56, 97)
            + 0.20 * _scale(eff_acs, 160, 255, 56, 96)
            + 0.14 * _scale(eff_kast, 62, 79, 56, 96)
            + 0.18 * _scale(eff_wr, 0.25, 0.78, 56, 97)
        )
        stage_bonus = min(5.5, im * 0.22) + (2.0 if champs_maps >= 6 else (1.0 if champs_maps >= 2 else 0.0))
        raw_intl = 60.0 + (im / (im + 3.0)) * (perf - 60.0) + stage_bonus
        intl_stat = int(round(max(57, min(98, raw_intl))))

    kast_score = _scale(kast, 60, 79, 60, 98)
    sup = clamp_stat(0.65 * _scale(apr, 0.14, 0.42, 56, 98) + 0.35 * kast_score + caliber)
    surv = 1.0 - float(dpr) if dpr is not None else None
    con = clamp_stat(0.45 * kast_score + 0.30 * _scale(surv, 0.17, 0.38, 58, 98) + 0.25 * _scale(rating, 0.74, 1.27) + caliber)

    wr_score = _scale(win_rate, 0.28, 0.78, 66, 95)
    close_wr_score = _scale(close_wr, 0.30, 0.75, 68, 96)
    map_breadth = _scale(distinct_maps, 2, 7, 66, 96)

    tactical_core = (
        0.35 * wr_score
        + 0.30 * close_wr_score
        + 0.15 * map_breadth
        + 0.15 * kast_score
        + min(7.5, float(intl_maps) * 0.45)
    )

    if is_igl:
        igl_stat = int(round(max(78, min(98, tactical_core))))
        igl_score = igl_stat
    elif is_career_igl or is_secondary_caller:
        penalty = 5.0 if (is_career_igl and is_secondary_caller) else (6.5 if is_career_igl else 6.0)
        floor = 75 if is_career_igl else 73
        ceil = 90 if is_career_igl else 86
        igl_stat = int(round(max(floor, min(ceil, tactical_core - penalty))))
        igl_score = None
    else:
        comms_base = (
            0.45 * _scale(kast, 61, 80, 52 if role == "Duelist" else 58, 68 if role == "Duelist" else 74, default=56 if role == "Duelist" else 63)
            + 0.35 * _scale(close_wr, 0.32, 0.72, 54 if role == "Duelist" else 58, 68 if role == "Duelist" else 74, default=58 if role == "Duelist" else 63)
            + 0.20 * _scale(apr, 0.14, 0.40, 52 if role == "Duelist" else 58, 68 if role == "Duelist" else 75, default=56 if role == "Duelist" else 63)
            + min(3.5, float(intl_maps) * 0.18)
        )
        floor, ceil = (54, 70) if role == "Duelist" else (60, 76)
        igl_stat = int(round(max(floor, min(ceil, comms_base))))
        igl_score = None

    return {
        "FRG": frg,
        "AIM": aim,
        "STG": intl_stat,
        "SUP": sup,
        "CON": con,
        "IGL": igl_stat,
    }, igl_score


def simulator_catalog(early_match_filter, season_power):
    with connect() as db, db.cursor() as cursor:
        cursor.execute(f"""
            WITH played AS MATERIALIZED (
                SELECT g.id AS game_id, s.year, t.title ~* '^Valorant Champions 20' AS champions,
                       GREATEST(1, COALESCE(g.team1_score, 0) + COALESCE(g.team2_score, 0)) AS rounds,
                       (t.title ~* '(^Valorant Champions 20|masters|lock//in)'
                        AND NOT (s.year = 2021 AND t.title ~* 'stage 1: masters')) AS intl,
                       ABS(g.team1_score - g.team2_score) <= 3 AS close_map,
                       m.team1_id, m.team2_id, g.team1_score, g.team2_score,
                       lower(split_part(trim(g.map_name), ' ', 1)) AS map_key
                FROM games g JOIN matches m ON m.id = g.match_id
                JOIN tournaments t ON t.id = m.tournament_id JOIN seasons s ON s.season_id = t.season_id
                WHERE t.tier = 'tier1' AND s.year BETWEEN 2021 AND 2026
                  AND lower(m.status) IN ('final', 'completed', 'complete')
                  AND g.team1_score IS NOT NULL AND g.team2_score IS NOT NULL
                  AND (s.year <> 2021 OR ({early_match_filter}))
            ),
            totals AS (
                SELECT played.year, stats.player_id, stats.team_id,
                       COUNT(DISTINCT stats.game_id) AS maps,
                       COUNT(DISTINCT stats.game_id) FILTER (WHERE champions) AS champs_maps,
                       AVG(stats.rating) AS rating, AVG(stats.acs) AS acs,
                       AVG(stats.headshot_percentage) AS hs_pct,
                       AVG(stats.adr) AS adr,
                       AVG(stats.kast_percentage) AS kast,
                       SUM(stats.kills) AS kills,
                       SUM(stats.deaths) AS deaths,
                       SUM(stats.assists) AS assists,
                       SUM(stats.first_kills) AS first_kills,
                       SUM(stats.first_deaths) AS first_deaths,
                       SUM(played.rounds) AS rounds,
                       COUNT(DISTINCT played.game_id) FILTER (WHERE played.intl) AS intl_maps,
                       AVG(stats.rating) FILTER (WHERE played.intl) AS intl_rating,
                       AVG(stats.acs) FILTER (WHERE played.intl) AS intl_acs,
                       AVG(stats.kast_percentage) FILTER (WHERE played.intl) AS intl_kast,
                       COUNT(DISTINCT played.game_id) FILTER (
                           WHERE played.intl AND (
                               (stats.team_id = played.team1_id AND played.team1_score > played.team2_score)
                               OR (stats.team_id = played.team2_id AND played.team2_score > played.team1_score)
                           )
                       ) AS intl_wins,
                       COUNT(DISTINCT played.map_key) AS distinct_maps,
                       COUNT(DISTINCT played.game_id) FILTER (
                           WHERE (stats.team_id = played.team1_id AND played.team1_score > played.team2_score)
                              OR (stats.team_id = played.team2_id AND played.team2_score > played.team1_score)
                       ) AS map_wins,
                       COUNT(DISTINCT played.game_id) FILTER (WHERE played.close_map) AS close_maps,
                       COUNT(DISTINCT played.game_id) FILTER (
                           WHERE played.close_map AND (
                               (stats.team_id = played.team1_id AND played.team1_score > played.team2_score)
                               OR (stats.team_id = played.team2_id AND played.team2_score > played.team1_score)
                           )
                       ) AS close_wins,
                       ARRAY_AGG(stats.agent) AS agents
                FROM played JOIN player_stats stats ON stats.game_id = played.game_id
                WHERE stats.player_id IS NOT NULL AND stats.team_id IS NOT NULL
                GROUP BY 1, 2, 3
                HAVING COUNT(DISTINCT stats.game_id) >= 10
                    OR COUNT(DISTINCT stats.game_id) FILTER (WHERE champions) >= 2
            )
            SELECT totals.*, p.canonical_name, p.image_url, p.image_local_path,
                   t.canonical_name, t.logo_url, t.logo_local_path
            FROM totals JOIN players p USING (player_id) JOIN teams t USING (team_id)
            ORDER BY year, maps DESC, team_id, player_id
        """)
        stats = cursor.fetchall()
        cursor.execute("""
            SELECT side.team_id, s.year, t.title, t.region, COUNT(*)
            FROM matches m JOIN tournaments t ON t.id=m.tournament_id
            JOIN seasons s ON s.season_id=t.season_id
            CROSS JOIN LATERAL (VALUES (m.team1_id), (m.team2_id)) AS side(team_id)
            WHERE t.tier='tier1' AND s.year BETWEEN 2021 AND 2026 AND side.team_id IS NOT NULL
              AND t.title !~* '(^Valorant Champions 20|lock//in)'
              AND (t.title !~* 'masters' OR (s.year=2021 AND t.title ~* 'stage 1: masters'))
            GROUP BY 1, 2, 3, 4
        """)
        team_regions = defaultdict(Counter)
        for team_id, year, title, region, matches in cursor:
            region = territory(title, region)
            if region:
                team_regions[team_id, year][region] += matches

        cursor.execute("""
            SELECT DISTINCT initcap(lower(split_part(trim(g.map_name), ' ', 1)))
            FROM games g JOIN matches m ON m.id=g.match_id
            JOIN tournaments t ON t.id=m.tournament_id
            WHERE t.title='Valorant Champions 2026'
              AND g.team1_score IS NOT NULL AND g.team2_score IS NOT NULL
        """)
        map_pool = sorted(row[0] for row in cursor if row[0] in MAP_NAMES)
        if len(map_pool) < 5:
            raise ValueError("The Champions 2026 map pool is missing from the database.")

        cursor.execute("""
            WITH pool_games AS MATERIALIZED (
                SELECT g.id AS game_id,
                       initcap(lower(split_part(trim(g.map_name), ' ', 1))) AS map
                FROM games g JOIN matches m ON m.id=g.match_id JOIN tournaments t ON t.id=m.tournament_id
                JOIN seasons s ON s.season_id=t.season_id
                WHERE t.tier='tier1' AND s.year BETWEEN 2021 AND 2026
                  AND initcap(lower(split_part(trim(g.map_name), ' ', 1))) = ANY(%s)
                  AND lower(m.status) IN ('final', 'completed', 'complete')
                  AND g.team1_score IS NOT NULL AND g.team2_score IS NOT NULL
            ),
            picks AS (
                SELECT ps.game_id, ps.team_id, ps.player_id, pg.map,
                       regexp_replace(lower(ps.agent), '[^a-z0-9]', '', 'g') AS agent
                FROM pool_games pg
                JOIN player_stats ps ON ps.game_id = pg.game_id
                WHERE ps.team_id IS NOT NULL AND ps.agent IS NOT NULL
            ),
            lineups AS (
                SELECT map, ARRAY_AGG(DISTINCT agent ORDER BY agent) AS agents
                FROM picks
                GROUP BY game_id, team_id, map
                HAVING COUNT(DISTINCT player_id)=5
            )
            SELECT map, agents, COUNT(*) FROM lineups
            WHERE cardinality(agents)=5 GROUP BY 1,2 ORDER BY 1,3 DESC,2
        """, (map_pool,))
        catalog = agent_catalog()
        comps = defaultdict(list)
        for map_name, agents, count in cursor:
            if len(comps[map_name]) < 6 and all(agent in catalog for agent in agents):
                comps[map_name].append({"agents": agents, "uses": count})

    bundled_players = _bundled_assets("players")
    bundled_teams = _bundled_assets("teams")
    valid_assets = set(bundled_players.values()) | set(bundled_teams.values())
    parsed_entries = []
    for (year, pid, team_id, maps, champs_maps, rating, acs, hs_pct, adr, kast,
         kills, deaths, assists, first_kills, first_deaths, rounds, intl_maps,
         intl_rating, intl_acs, intl_kast, intl_wins,
         distinct_maps, map_wins, close_maps, close_wins,
         picks, name, image, local, team, logo, logo_local) in stats:
        role = agent_profile(picks)["role"]
        preferences = Counter(re.sub(r"[^a-z0-9]", "", pick.lower()) for pick in picks if pick)
        power_score = season_power.get((year, pid))
        # Keep 70 power points at the engine's neutral 1.0 strength.
        skill = (round(1 + (power_score - 70) / 100, 4) if power_score is not None
                 else _skill(rating, acs, maps))
        bundled = bundled_players.get(pid) or f"/assets/players/{pid}_{Path(urlsplit(image or '').path).name}"
        media = _media(local, image, bundled=bundled, valid_assets=valid_assets)
        team_logo = _media(logo_local, logo, bundled=bundled_teams.get(team_id), valid_assets=valid_assets)
        kd_val = (float(kills) / float(deaths)) if kills is not None and deaths else None
        fk_total = (first_kills or 0) + (first_deaths or 0)
        fkpr = (float(first_kills) / float(rounds)) if first_kills is not None and rounds else None
        fk_pct = (float(first_kills) / float(fk_total)) if first_kills is not None and fk_total else None
        apr = (float(assists) / float(rounds)) if assists is not None and rounds else None
        dpr = (float(deaths) / float(rounds)) if deaths is not None and rounds else None
        win_rate = ((float(map_wins or 0) + 1.5) / (float(maps) + 3.0)) if maps else None
        close_wr = ((float(close_wins or 0) + 2.0) / (float(close_maps or 0) + 4.0))
        parsed_entries.append({
            "year": year, "pid": pid, "team_id": team_id, "team": team,
            "name": name, "maps": maps, "champs_maps": champs_maps,
            "role": role, "skill": skill, "power_score": power_score,
            "media": media, "team_logo": team_logo,
            "preferences": preferences, "rating": rating, "acs": acs, "adr": adr,
            "kast": kast, "hs_pct": hs_pct, "kd_val": kd_val, "map_wins": map_wins,
            "fkpr": fkpr, "fk_pct": fk_pct, "apr": apr, "dpr": dpr,
            "win_rate": win_rate, "close_wr": close_wr,
            "intl_maps": intl_maps, "intl_rating": intl_rating,
            "intl_acs": intl_acs, "intl_kast": intl_kast, "intl_wins": intl_wins,
            "distinct_maps": distinct_maps,
        })

    team_igls = _resolve_team_igls(parsed_entries)

    versions = {}
    champ_rosters = defaultdict(list)
    for entry in parsed_entries:
        year = entry["year"]
        pid = entry["pid"]
        team_id = entry["team_id"]
        name = entry["name"]
        role = entry["role"]
        maps = entry["maps"]
        champs_maps = entry["champs_maps"]
        is_igl = team_igls.get((year, team_id)) == pid
        lower_name = (name or "").strip().lower()
        team_key = (entry["team"] or "").strip().lower()
        secondary_set = TEAM_YEAR_SECONDARY_CALLERS.get((team_key, year), frozenset())
        is_career_igl = lower_name in KNOWN_IGLS
        is_secondary_caller = (not is_igl) and (lower_name in secondary_set or lower_name in KNOWN_SECONDARY_CALLERS)
        calling_role = "primary" if is_igl else ("secondary" if (is_career_igl or is_secondary_caller) else "support")
        substats, igl_score = _fifa_substats(
            {
                "acs": entry["acs"], "adr": entry["adr"], "hs_pct": entry["hs_pct"],
                "kd": entry["kd_val"],
                "apr": entry["apr"], "kast": entry["kast"], "dpr": entry["dpr"],
                "rating": entry["rating"], "win_rate": entry["win_rate"],
                "close_wr": entry["close_wr"], "intl_maps": entry["intl_maps"],
                "champs_maps": entry["champs_maps"],
                "intl_rating": entry["intl_rating"], "intl_acs": entry["intl_acs"],
                "intl_kast": entry["intl_kast"], "intl_wins": entry["intl_wins"],
                "distinct_maps": entry["distinct_maps"], "role": role,
                "power_score": entry["power_score"],
            },
            is_igl=is_igl,
            is_career_igl=is_career_igl,
            is_secondary_caller=is_secondary_caller,
        )
        ovr, tier = _ovr_from_substats(
            substats, role, is_igl, entry["power_score"], entry["intl_maps"],
            is_secondary_caller=(is_secondary_caller or is_career_igl),
        )

        media = entry["media"]
        team_logo = entry["team_logo"]
        player = {
            "id": pid, "year": year, "name": name, "image": media,
            "team": entry["team"], "team_logo": team_logo, "role": role,
            "skill": entry["skill"], "power_score": entry["power_score"],
            "ovr": ovr, "tier": tier, "substats": substats,
            "is_igl": is_igl, "igl_score": igl_score, "calling_role": calling_role,
            "intl_maps": int(entry["intl_maps"] or 0),
            "intl_rating": round(float(entry["intl_rating"]), 2) if entry["intl_rating"] is not None else None,
            "rating": round(float(entry["rating"]), 2) if entry["rating"] is not None else None,
            "acs": round(float(entry["acs"])) if entry["acs"] is not None else None,
            "adr": round(float(entry["adr"])) if entry["adr"] is not None else None,
            "kast": round(float(entry["kast"]), 1) if entry["kast"] is not None else None,
            "hs_pct": round(float(entry["hs_pct"]), 1) if entry["hs_pct"] is not None else None,
            "kd": round(entry["kd_val"], 2) if entry["kd_val"] is not None else None,
            "win_rate": round(100.0 * float(entry["map_wins"] or 0) / float(maps), 1) if maps else None,
            "has_local_image": any(src.startswith("/assets/") for src in media),
            "agents": [agent for agent, _ in entry["preferences"].most_common() if agent in catalog][:6],
        }
        if role and maps >= 10 and player["image"]:
            versions.setdefault((year, pid), player)
        if champs_maps >= 2:
            champ_rosters[year, team_id].append((champs_maps, maps, player, team_logo))

    draft = defaultdict(list)
    for player in versions.values():
        draft[player["year"], player["role"]].append(player)
    draft_pool = [
        player for candidates in draft.values()
        for player in sorted(candidates, key=lambda p: (p["has_local_image"], p["skill"]), reverse=True)[:60]
    ]
    teams = []
    for (year, team_id), entries in champ_rosters.items():
        if len(entries) < 5:
            continue
        entries.sort(key=lambda row: (-row[0], -row[1], row[2]["id"]))
        region = team_regions.get((team_id, year))
        if not region:
            region = next((team_regions[team_id, later] for later in range(year + 1, 2027)
                           if (team_id, later) in team_regions), None)
        if not region:
            continue
        roster = [entry[2] for entry in entries[:5]]
        logo_sources = entries[0][3]
        if not logo_sources or not all(player["image"] for player in roster):
            continue
        teams.append({
            "id": f"{team_id}-{year}", "org": team_id, "year": year, "name": roster[0]["team"],
            "region": region.most_common(1)[0][0], "logo": logo_sources, "roster": roster,
            "has_local_logo": any(src.startswith("/assets/") for src in logo_sources),
            "local_player_images": sum(1 for player in roster if player["has_local_image"]),
        })
    if any(len({team["org"] for team in teams if team["region"] == region}) < 4 for region in REGIONS):
        raise ValueError("Four historical Champions teams with complete images per territory are required.")
    if any(len(comps[name]) == 0 for name in map_pool):
        raise ValueError("The simulator is missing historical agent compositions.")
    return {
        "regions": REGIONS, "players": draft_pool, "teams": teams,
        "maps": map_pool, "comps": dict(comps),
        "agents": {key: {field: entry[field] for field in ("name", "role", "image")}
                   for key, entry in catalog.items()},
    }
