"""Backfill and locally cache pro player portraits and team logos for the simulator."""

import argparse
from concurrent.futures import ThreadPoolExecutor, as_completed
import io
import logging
from pathlib import Path
import re
import threading
import time
from urllib.parse import unquote, urljoin, urlsplit

from bs4 import BeautifulSoup
from curl_cffi import requests
from curl_cffi.requests.exceptions import RequestException
from PIL import Image

from src.db.database import connect
from src.db.import_vlr import is_placeholder_media
from src.web.app import ranking_match


ROOT = Path(__file__).resolve().parents[1]
STATIC_DIR = ROOT / "src" / "web" / "static"
PLAYERS_DIR = STATIC_DIR / "assets" / "players"
TEAMS_DIR = STATIC_DIR / "assets" / "teams"
LIQUIPEDIA_API = "https://liquipedia.net/valorant/api.php"
LIQUIPEDIA_HEADERS = {
    "User-Agent": "VCTFormline/1.0 (local research image backfill)",
    "Accept-Encoding": "gzip",
}
ALLOWED_IMAGE_HOSTS = {"vlr.gg", "www.vlr.gg", "owcdn.net", "static.lolesports.com"}
CONTENT_EXTENSIONS = {
    "image/png": ".png",
    "image/jpeg": ".jpg",
    "image/jpg": ".jpg",
    "image/webp": ".webp",
    "image/gif": ".gif",
}
REJECT_LP_PATTERNS = (
    "placeholder",
    "silhouette",
    "sil.png",
    "noimage",
    "no_image",
    "no-image",
    "default_avatar",
    "flag",
    "_hd.png",
    "allmode",
    "logo_filler",
    "valorant_icon",
    "icon.png",
)
MAX_IMAGE_BYTES = 10 * 1024 * 1024
LOG = logging.getLogger("vct.backfill_images")

_thread_local = threading.local()
_vlr_lock = threading.Lock()
_lp_lock = threading.Lock()
_last_vlr_request = 0.0
_last_lp_request = 0.0
_lp_rate_limited = False


def _session():
    session = getattr(_thread_local, "session", None)
    if session is None:
        session = requests.Session(impersonate="chrome120")
        _thread_local.session = session
    return session


def _safe_asset_name(url):
    name = Path(unquote(urlsplit(url).path)).name
    safe = re.sub(r"[^A-Za-z0-9._-]", "_", name)
    return safe if safe and safe != "." else "image"


def _local_exists(local_path):
    if not local_path or not local_path.startswith("/assets/"):
        return False
    target = (STATIC_DIR / local_path.lstrip("/")).resolve()
    return target.is_relative_to(STATIC_DIR / "assets") and target.is_file()


def _valid_remote_url(url):
    if not url:
        return False
    parsed = urlsplit(url)
    if parsed.scheme != "https":
        return False
    supported = parsed.hostname in {"vlr.gg", "www.vlr.gg", "owcdn.net"} or (
        parsed.hostname == "static.lolesports.com" and parsed.path.startswith("/players/")
    )
    if not supported:
        return False
    return not is_placeholder_media(url) and not re.search(r"/(?:sil|vlr)\.png$", parsed.path, re.I)


def _fetch(
    url, *, headers=None, params=None, throttle_kind=None, min_interval=0.1,
    retries=3, timeout=25, stop_on_429=False,
):
    global _last_vlr_request, _last_lp_request
    sess = _session()
    for attempt in range(retries):
        if throttle_kind == "vlr":
            with _vlr_lock:
                wait = min_interval - (time.monotonic() - _last_vlr_request)
                if wait > 0:
                    time.sleep(wait)
                _last_vlr_request = time.monotonic()
        elif throttle_kind == "lp":
            with _lp_lock:
                wait = min_interval - (time.monotonic() - _last_lp_request)
                if wait > 0:
                    time.sleep(wait)
                _last_lp_request = time.monotonic()
        elif min_interval > 0:
            time.sleep(min_interval)

        try:
            resp = sess.get(url, headers=headers, params=params, timeout=timeout)
        except RequestException as error:
            if attempt == retries - 1:
                LOG.debug("Request failed for %s: %s", url, error)
                return None
            time.sleep(1.5 * (2**attempt))
            continue

        if resp.status_code == 200:
            return resp
        if resp.status_code in (404, 410) or (stop_on_429 and resp.status_code == 429):
            return resp
        if resp.status_code != 429 and resp.status_code < 500:
            LOG.debug("HTTP %s for %s", resp.status_code, url)
            return None
        wait = 3.0 * (2**attempt) if resp.status_code == 429 else 1.5 * (2**attempt)
        time.sleep(wait)
    return None


def _save_image_bytes(url, target_base, *, headers=None, min_bytes=500, throttle_kind=None, min_interval=0.08):
    resp = _fetch(
        url,
        headers=headers,
        throttle_kind=throttle_kind,
        min_interval=min_interval,
        retries=3,
    )
    if resp is None or resp.status_code != 200:
        status = getattr(resp, "status_code", None)
        return None, status
    content_type = resp.headers.get("content-type", "").split(";", 1)[0].strip().lower()
    ext = CONTENT_EXTENSIONS.get(content_type)
    if ext is None or not content_type.startswith("image/"):
        return None, "bad_type"
    if len(resp.content) < min_bytes or len(resp.content) > MAX_IMAGE_BYTES:
        return None, "bad_size"
    try:
        im = Image.open(io.BytesIO(resp.content))
        im.verify()
    except Exception:
        return None, "bad_image"

    target = target_base.with_suffix(ext)
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_bytes(resp.content)
    return f"/{target.relative_to(STATIC_DIR).as_posix()}", 200


def fix_team_aliases(cursor):
    """Copy verified logos onto known 2026 short-tag duplicate team rows if missing."""
    fixed = 0
    for target_id, source_id in ((90, 89), (57, 56)):
        cursor.execute(
            "SELECT logo_url, logo_local_path FROM teams WHERE team_id = %s",
            (target_id,),
        )
        t_row = cursor.fetchone()
        if not t_row:
            continue
        if _local_exists(t_row[1]):
            continue
        cursor.execute(
            "SELECT canonical_name, logo_url, logo_local_path FROM teams WHERE team_id = %s",
            (source_id,),
        )
        s_row = cursor.fetchone()
        if not s_row:
            continue
        _, src_url, src_local = s_row
        if not _local_exists(src_local):
            continue
        cursor.execute(
            """
            UPDATE teams
            SET logo_url = COALESCE(logo_url, %s),
                logo_local_path = %s
            WHERE team_id = %s
            """,
            (src_url, src_local, target_id),
        )
        fixed += 1
        LOG.info("Copied verified logo from team %s (%s) -> %s", source_id, src_local, target_id)
    return fixed


def _eligible_entities(cursor):
    early = ranking_match("m", "t.title", 2021)
    cursor.execute(
        f"""
        WITH played AS MATERIALIZED (
            SELECT g.id AS game_id, s.year, t.title ~* '^Valorant Champions 20' AS champions
            FROM games g
            JOIN matches m ON m.id = g.match_id
            JOIN tournaments t ON t.id = m.tournament_id
            JOIN seasons s ON s.season_id = t.season_id
            WHERE t.tier = 'tier1'
              AND s.year BETWEEN 2021 AND 2026
              AND lower(m.status) IN ('final', 'completed', 'complete')
              AND g.team1_score IS NOT NULL
              AND g.team2_score IS NOT NULL
              AND (s.year <> 2021 OR ({early}))
        ),
        totals AS (
            SELECT played.year, stats.player_id, stats.team_id,
                   COUNT(DISTINCT stats.game_id) AS maps,
                   COUNT(DISTINCT stats.game_id) FILTER (WHERE champions) AS champs_maps
            FROM played
            JOIN player_stats stats ON stats.game_id = played.game_id
            WHERE stats.player_id IS NOT NULL AND stats.team_id IS NOT NULL
            GROUP BY 1, 2, 3
            HAVING COUNT(DISTINCT stats.game_id) >= 10
                OR COUNT(DISTINCT stats.game_id) FILTER (WHERE champions) >= 2
        )
        SELECT p.player_id, p.canonical_name, MAX(t.canonical_name) AS team_name,
               p.source_url, p.image_url, p.image_local_path,
               MAX(totals.champs_maps) AS cm, MAX(totals.year) AS ly, SUM(totals.maps) AS tm
        FROM totals
        JOIN players p USING (player_id)
        JOIN teams t USING (team_id)
        GROUP BY p.player_id, p.canonical_name, p.source_url, p.image_url, p.image_local_path
        ORDER BY cm DESC, ly DESC, tm DESC, p.player_id
        """
    )
    players = cursor.fetchall()

    cursor.execute(
        f"""
        WITH played AS MATERIALIZED (
            SELECT g.id AS game_id, s.year, t.title ~* '^Valorant Champions 20' AS champions
            FROM games g
            JOIN matches m ON m.id = g.match_id
            JOIN tournaments t ON t.id = m.tournament_id
            JOIN seasons s ON s.season_id = t.season_id
            WHERE t.tier = 'tier1'
              AND s.year BETWEEN 2021 AND 2026
              AND lower(m.status) IN ('final', 'completed', 'complete')
              AND g.team1_score IS NOT NULL
              AND g.team2_score IS NOT NULL
              AND (s.year <> 2021 OR ({early}))
        )
        SELECT t.team_id, t.canonical_name, t.source_url, t.logo_url, t.logo_local_path,
               COUNT(DISTINCT played.game_id) FILTER (WHERE champions) AS cm,
               MAX(played.year) AS ly,
               COUNT(DISTINCT played.game_id) AS tm
        FROM played
        JOIN player_stats ps ON ps.game_id = played.game_id
        JOIN teams t ON t.team_id = ps.team_id
        GROUP BY 1, 2, 3, 4, 5
        HAVING COUNT(DISTINCT played.game_id) >= 10
            OR COUNT(DISTINCT played.game_id) FILTER (WHERE champions) >= 2
        ORDER BY cm DESC, ly DESC, tm DESC, t.team_id
        """
    )
    teams = cursor.fetchall()
    return players, teams


def download_existing_caches(cursor, workers=4):
    """Download remote catalog URLs into src/web/static/assets/ where local file is missing."""
    players, teams = _eligible_entities(cursor)

    team_tasks = []
    for tid, name, src_url, logo_url, logo_local, *_ in teams:
        if _local_exists(logo_local):
            continue
        if _valid_remote_url(logo_url):
            team_tasks.append(("teams", tid, logo_url, TEAMS_DIR / f"{tid}_{_safe_asset_name(logo_url)}"))

    player_tasks = []
    for pid, name, team_name, src_url, img_url, img_local, *_ in players:
        if _local_exists(img_local):
            continue
        bundled = f"/assets/players/{pid}_{_safe_asset_name(img_url)}" if _valid_remote_url(img_url) else None
        if bundled and _local_exists(bundled):
            cursor.execute("UPDATE players SET image_local_path = %s WHERE player_id = %s", (bundled, pid))
            continue
        if _valid_remote_url(img_url):
            player_tasks.append(("players", pid, img_url, PLAYERS_DIR / f"{pid}_{_safe_asset_name(img_url)}"))

    cached = {"teams": 0, "players": 0}
    broken_players = set()

    def _run_job(table, eid, url, target_base):
        local_path, status = _save_image_bytes(url, target_base, min_bytes=400, min_interval=0.05)
        return table, eid, local_path, status

    with ThreadPoolExecutor(max_workers=workers) as pool:
        futures = [pool.submit(_run_job, *job) for job in (team_tasks + player_tasks)]
        for fut in as_completed(futures):
            table, eid, local_path, status = fut.result()
            if local_path:
                col = "logo_local_path" if table == "teams" else "image_local_path"
                id_col = "team_id" if table == "teams" else "player_id"
                cursor.execute(f"UPDATE {table} SET {col} = %s WHERE {id_col} = %s", (local_path, eid))
                cached[table] += 1
            elif table == "players":
                broken_players.add(eid)
                if status in (404, 410):
                    cursor.execute("UPDATE players SET image_url = NULL WHERE player_id = %s", (eid,))

    return cached, broken_players


def _try_vlr_player(source_url, pid):
    if not source_url or "vlr.gg/player/" not in source_url:
        return None, None
    resp = _fetch(source_url, throttle_kind="vlr", min_interval=0.6)
    if resp is None or resp.status_code != 200:
        return None, None
    soup = BeautifulSoup(resp.text, "html.parser")
    img = soup.select_one(".wf-avatar.mod-player img")
    if not img or not img.get("src"):
        return None, None
    image_url = urljoin("https://www.vlr.gg", img["src"])
    if not _valid_remote_url(image_url):
        return None, None
    target_base = PLAYERS_DIR / f"{pid}_{_safe_asset_name(image_url)}"
    local_path, _ = _save_image_bytes(image_url, target_base, min_bytes=500, min_interval=0.05)
    if not local_path:
        return None, None
    return image_url, local_path


def _lp_is_rejected_image(url_or_name):
    lowered = url_or_name.lower()
    return any(pat in lowered for pat in REJECT_LP_PATTERNS)


def _best_srcset_url(img_tag):
    srcset = img_tag.get("srcset")
    best_url = img_tag.get("src")
    best_scale = 1.0
    if srcset:
        for part in srcset.split(","):
            tokens = part.strip().split()
            if not tokens:
                continue
            cand = tokens[0]
            scale = 1.0
            if len(tokens) > 1 and tokens[1].endswith("x"):
                try:
                    scale = float(tokens[1][:-1])
                except ValueError:
                    scale = 1.0
            if scale >= best_scale:
                best_scale = scale
                best_url = cand
    return urljoin("https://liquipedia.net", best_url) if best_url else None


def _looks_like_player_infobox(soup):
    infobox = soup.select_one(".fo-nttax-infobox, .infobox-valorant, .infobox-wrapper")
    if infobox is None:
        return False
    text = infobox.get_text(" ", strip=True).lower()
    player_markers = ("nationality", "born", "approx. total winnings", "status", "role")
    non_player_markers = ("prize pool", "organizer", "series", "location")
    if any(m in text for m in non_player_markers) and "born" not in text and "nationality" not in text:
        return False
    return sum(1 for m in player_markers if m in text) >= 2


def _lp_parse_page_image(title):
    global _lp_rate_limited
    if _lp_rate_limited:
        return None
    resp = _fetch(
        LIQUIPEDIA_API,
        headers=LIQUIPEDIA_HEADERS,
        params={
            "action": "parse",
            "page": title,
            "prop": "text",
            "redirects": "1",
            "format": "json",
        },
        throttle_kind="lp",
        min_interval=1.1,
        retries=1,
        timeout=15,
        stop_on_429=True,
    )
    if resp is not None and resp.status_code == 429:
        _lp_rate_limited = True
        LOG.warning("Liquipedia returned HTTP 429; skipping Liquipedia for remaining players.")
        return None
    if resp is None or resp.status_code != 200:
        return None
    try:
        data = resp.json()
    except ValueError:
        return None
    if "error" in data or "parse" not in data:
        return None
    html = data["parse"].get("text", {}).get("*", "")
    if not html:
        return None
    soup = BeautifulSoup(html, "html.parser")
    if not _looks_like_player_infobox(soup):
        return None
    img = soup.select_one(".fo-nttax-infobox .infobox-image img, .infobox-image img")
    if not img:
        return None
    url = _best_srcset_url(img)
    if not url or _lp_is_rejected_image(url):
        return None
    return url


def _lp_search_titles(query):
    global _lp_rate_limited
    if _lp_rate_limited:
        return []
    resp = _fetch(
        LIQUIPEDIA_API,
        headers=LIQUIPEDIA_HEADERS,
        params={
            "action": "query",
            "list": "search",
            "srsearch": query,
            "srlimit": "5",
            "format": "json",
        },
        throttle_kind="lp",
        min_interval=1.1,
        retries=1,
        timeout=15,
        stop_on_429=True,
    )
    if resp is not None and resp.status_code == 429:
        _lp_rate_limited = True
        LOG.warning("Liquipedia returned HTTP 429; skipping Liquipedia for remaining players.")
        return []
    if resp is None or resp.status_code != 200:
        return []
    try:
        data = resp.json()
    except ValueError:
        return []
    return [hit["title"] for hit in data.get("query", {}).get("search", []) if "title" in hit]


def _try_liquipedia_player(pid, canonical_name, team_name):
    if _lp_rate_limited:
        return None
    raw = canonical_name.strip()
    candidates = []
    for cand in (
        raw,
        raw.upper() if len(raw) <= 4 else None,
        f"{raw} (VALORANT player)",
    ):
        if cand and cand not in candidates:
            candidates.append(cand)

    tried = set()
    img_url = None
    for title in candidates:
        key = title.lower()
        if key in tried:
            continue
        tried.add(key)
        img_url = _lp_parse_page_image(title)
        if img_url:
            break

    if not img_url:
        queries = [f"{raw} {team_name}".strip(), raw] if team_name else [raw]
        for q in queries:
            if not q:
                continue
            hits = 0
            for title in _lp_search_titles(q):
                if title.lower() in tried:
                    continue
                tried.add(title.lower())
                if "/" in title or title.lower().startswith(("vct ", "valorant ")):
                    continue
                img_url = _lp_parse_page_image(title)
                hits += 1
                if img_url or hits >= 2:
                    break
            if img_url:
                break

    if not img_url:
        return None

    target_base = PLAYERS_DIR / f"{pid}_lp_{_safe_asset_name(img_url)}"
    local_path, _ = _save_image_bytes(
        img_url,
        target_base,
        headers=LIQUIPEDIA_HEADERS,
        min_bytes=2000,
        throttle_kind="lp",
        min_interval=0.5,
    )
    return local_path


def _try_bo3_player(pid, canonical_name):
    slug = re.sub(r"[^a-z0-9]+", "-", canonical_name.lower()).strip("-")
    if not slug:
        return None
    for cand in (slug, f"{slug}-1", f"{slug}-2"):
        resp = _fetch(
            f"https://api.bo3.gg/api/v1/players/{cand}",
            min_interval=0.25,
            retries=2,
            timeout=10,
        )
        if resp is None or resp.status_code != 200:
            continue
        try:
            data = resp.json()
        except ValueError:
            continue
        if data.get("discipline_id") != 2:
            continue
        image_url = data.get("image_url")
        if not isinstance(image_url, str) or not image_url.startswith("https://"):
            return None
        target_base = PLAYERS_DIR / f"{pid}_bo3_{_safe_asset_name(image_url)}"
        local_path, _ = _save_image_bytes(image_url, target_base, min_bytes=1000, min_interval=0.1)
        if local_path:
            return local_path
        return None
    return None


def fill_missing_players(cursor, max_missing=160, broken_players=None, db=None):
    players, _ = _eligible_entities(cursor)
    broken_players = broken_players or set()
    queue = []
    relinked = 0
    for pid, name, team_name, src_url, img_url, img_local, cm, ly, tm in players:
        if _local_exists(img_local):
            continue
        existing_local = next(
            (p for p in PLAYERS_DIR.glob(f"{pid}_*") if ("_lp_" in p.name or "_bo3_" in p.name) and not _lp_is_rejected_image(p.name)),
            None,
        )
        if existing_local and existing_local.is_file():
            rel = f"/{existing_local.relative_to(STATIC_DIR).as_posix()}"
            cursor.execute("UPDATE players SET image_local_path = %s WHERE player_id = %s", (rel, pid))
            if db is not None:
                db.commit()
            relinked += 1
            LOG.info("Linked existing file for %s -> %s", name, rel)
            continue
        if _valid_remote_url(img_url) and pid not in broken_players:
            continue
        queue.append((pid, name, team_name, src_url, int(cm), int(ly), int(tm)))

    selected = queue[:max_missing]
    vlr_filled = 0
    bo3_filled = 0
    lp_filled = 0
    still_missing = []

    LOG.info("Found %d missing simulator-eligible players (%d relinked); processing top %d.",
             len(queue), relinked, len(selected))
    for idx, (pid, name, team_name, src_url, cm, ly, tm) in enumerate(selected, 1):
        vlr_url, vlr_local = _try_vlr_player(src_url, pid)
        if vlr_local:
            cursor.execute(
                "UPDATE players SET image_url = %s, image_local_path = %s WHERE player_id = %s",
                (vlr_url, vlr_local, pid),
            )
            if db is not None:
                db.commit()
            vlr_filled += 1
            LOG.info("[%d/%d] VLR filled %s (%s, cm=%d, ly=%d) -> %s", idx, len(selected), name, team_name, cm, ly, vlr_local)
            continue

        bo3_local = _try_bo3_player(pid, name)
        if bo3_local:
            cursor.execute(
                "UPDATE players SET image_local_path = %s WHERE player_id = %s",
                (bo3_local, pid),
            )
            if db is not None:
                db.commit()
            bo3_filled += 1
            LOG.info("[%d/%d] BO3.gg filled %s (%s, cm=%d, ly=%d) -> %s", idx, len(selected), name, team_name, cm, ly, bo3_local)
            continue

        lp_local = _try_liquipedia_player(pid, name, team_name)
        if lp_local:
            cursor.execute(
                "UPDATE players SET image_local_path = %s WHERE player_id = %s",
                (lp_local, pid),
            )
            if db is not None:
                db.commit()
            lp_filled += 1
            LOG.info("[%d/%d] Liquipedia filled %s (%s, cm=%d, ly=%d) -> %s", idx, len(selected), name, team_name, cm, ly, lp_local)
            continue

        still_missing.append((pid, name, team_name, cm, ly, tm))
        LOG.info("[%d/%d] No image found for %s (%s, cm=%d, ly=%d)", idx, len(selected), name, team_name, cm, ly)

    return {
        "relinked": relinked,
        "queued": len(queue),
        "processed": len(selected),
        "vlr_filled": vlr_filled,
        "bo3_filled": bo3_filled,
        "lp_filled": lp_filled,
        "lp_rate_limited": _lp_rate_limited,
        "remaining_in_batch": len(still_missing),
        "still_missing_sample": still_missing[:20],
    }


def main():
    parser = argparse.ArgumentParser(description="Backfill and locally cache pro player and team images.")
    parser.add_argument("--fix-team-aliases", action="store_true", help="Copy logos onto m8/vl team aliases.")
    parser.add_argument("--download-existing", action="store_true", help="Cache remote image_url/logo_url locally.")
    parser.add_argument("--fill-missing", action="store_true", help="Fetch missing player photos from VLR.gg & Liquipedia.")
    parser.add_argument("--max-missing", type=int, default=160, help="Max missing players to scrape.")
    parser.add_argument("--workers", type=int, default=4, help="Workers for downloading existing URLs.")
    args = parser.parse_args()

    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")
    if not (args.fix_team_aliases or args.download_existing or args.fill_missing):
        args.fix_team_aliases = args.download_existing = args.fill_missing = True

    with connect() as db:
        with db.cursor() as cursor:
            summary = {}
            broken = set()
            if args.fix_team_aliases:
                summary["team_aliases_fixed"] = fix_team_aliases(cursor)
            if args.download_existing:
                cached, broken = download_existing_caches(cursor, workers=args.workers)
                summary["cached_existing"] = cached
                summary["broken_existing_urls"] = len(broken)
            if args.fill_missing:
                summary["missing_backfill"] = fill_missing_players(
                    cursor, max_missing=args.max_missing, broken_players=broken, db=db,
                )
            db.commit()
            print("SUMMARY:", summary)


if __name__ == "__main__":
    main()
