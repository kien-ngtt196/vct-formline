import json
import os
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import MagicMock, patch

from starlette.requests import Request

import app as asgi_app
from src.analytics import simulator as sim_analytics
from src.web import app as web_app, precompute


def _make_request(method, path, query_string=b""):
    return Request(
        {
            "type": "http",
            "method": method,
            "path": path,
            "query_string": query_string,
            "headers": [],
            "scheme": "http",
            "server": ("testserver", 80),
        }
    )


def _mock_db_connection(cursor):
    connection = MagicMock()
    connection.__enter__.return_value = connection
    connection.cursor.return_value.__enter__.return_value = cursor
    return connection


class WebAppTests(unittest.TestCase):
    def setUp(self):
        web_app.clear_caches()

    def tearDown(self):
        web_app.clear_caches()

    def test_cache_control_policy(self):
        self.assertEqual(web_app.cache_control_for("/api/health", {}, 200), "no-store")
        self.assertEqual(web_app.cache_control_for("/api/power-rankings", {}, 503), "no-store")
        self.assertEqual(web_app.cache_control_for("/missing", {}, 404), "no-store")
        self.assertEqual(
            web_app.cache_control_for("/", {}, 200),
            "public, max-age=0, s-maxage=300, stale-while-revalidate=3600",
        )
        self.assertEqual(
            web_app.cache_control_for("/api/power-rankings", {"year": ["2026"]}, 200),
            "public, max-age=60, s-maxage=300, stale-while-revalidate=3600",
        )
        self.assertEqual(
            web_app.cache_control_for("/app.js", {"v": ["65"]}, 200),
            "public, max-age=31536000, immutable",
        )
        self.assertEqual(
            web_app.cache_control_for("/vct-images/vct-mark.png", {}, 200),
            "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
        )

    def test_csp_allows_lolesports_portraits(self):
        csp = web_app.RESPONSE_HEADERS["Content-Security-Policy"]
        self.assertIn("https://static.lolesports.com", csp)

    def test_fastapi_serve_supports_get_and_head(self):
        cursor = MagicMock()
        connection = _mock_db_connection(cursor)

        with patch.object(web_app, "connect", return_value=connection):
            get_resp = asgi_app.serve(_make_request("GET", "/api/health"))
            head_resp = asgi_app.serve(_make_request("HEAD", "/api/health"))

        self.assertEqual(get_resp.status_code, 200)
        self.assertGreater(len(get_resp.body), 0)
        self.assertEqual(get_resp.headers["cache-control"], "no-store")

        self.assertEqual(head_resp.status_code, 200)
        self.assertEqual(head_resp.body, b"")
        self.assertEqual(head_resp.headers["content-length"], str(len(get_resp.body)))
        self.assertEqual(head_resp.headers["cache-control"], "no-store")

        route = next(r for r in asgi_app.app.routes if getattr(r, "path", None) == "/{path:path}")
        self.assertIn("GET", route.methods)
        self.assertIn("HEAD", route.methods)

    def test_team_search_uses_requested_year(self):
        cursor = MagicMock()
        cursor.fetchall.return_value = [
            (
                105,
                "sentinels",
                "https://owcdn.net/img/s.png",
                "/assets/teams/105.png",
                "https://www.vlr.gg/team/2/sentinels",
                "Americas",
            )
        ]
        connection = _mock_db_connection(cursor)

        with patch.object(web_app, "connect", return_value=connection):
            results = web_app.search_entities("sentinels", entity_type="teams", limit=10, year=2021)

        self.assertEqual(len(results), 1)
        self.assertEqual(results[0]["name"], "sentinels")
        sql, params = cursor.execute.call_args[0]
        self.assertNotIn("2026", sql)
        self.assertEqual(params.count(2021), 6)

    def test_team_details_populates_historical_year_stats_and_region(self):
        cursor = MagicMock()
        cursor.fetchone.return_value = (
            46,
            "paper rex",
            "https://owcdn.net/img/prx.png",
            "/assets/teams/46.png",
            "https://www.vlr.gg/team/624/paper-rex",
        )
        cursor.fetchall.side_effect = [
            [],
            [],
            [],
            [],
            [],
            [],
        ]
        connection = _mock_db_connection(cursor)
        ranked = [{"id": 46, "name": "paper rex", "region": "Pacific", "power_score": 61.5}]

        with (
            patch.object(web_app, "connect", return_value=connection),
            patch.object(web_app, "team_power_rankings", return_value=ranked) as mock_rankings,
        ):
            details = web_app.team_details(46, year=2025)

        mock_rankings.assert_called_once_with(2025)
        self.assertEqual(details["year"], 2025)
        self.assertEqual(details["region"], "Pacific")
        self.assertEqual(details["stats"], ranked[0])

    def test_team_power_rankings_ttl_cache_and_clear(self):
        sample = [{"id": 46, "power_score": 57.3}]
        with patch.object(web_app, "_compute_team_power_rankings", return_value=sample) as mock_compute:
            first = web_app.team_power_rankings(2026)
            second = web_app.team_power_rankings(2026)
            self.assertEqual(mock_compute.call_count, 1)
            self.assertIs(first, second)

            web_app.clear_caches()
            web_app.team_power_rankings(2026)
            self.assertEqual(mock_compute.call_count, 2)

    def test_index_strips_local_lab_on_vercel_only(self):
        with patch.dict(os.environ, {"VERCEL": "1"}):
            status, body, _ = web_app.get_response("/", {})
        self.assertEqual(status, 200)
        self.assertNotIn(b"5v5 Lab", body)
        self.assertNotIn(b"skirmish-workspace", body)
        self.assertNotIn(b"LOCAL LAB", body)

        env_without_vercel = os.environ.copy()
        env_without_vercel.pop("VERCEL", None)
        with patch.dict(os.environ, env_without_vercel, clear=True):
            status, body, _ = web_app.get_response("/", {})
        self.assertEqual(status, 200)
        self.assertIn(b"5v5 Lab", body)
        self.assertIn(b"skirmish-workspace", body)

    def test_fifa_card_ovr_tier_and_substats_calibration(self):
        icon_subs = {"FRG": 96, "AIM": 92, "STG": 95, "SUP": 72, "CON": 91, "IGL": 55}
        self.assertEqual(
            sim_analytics._ovr_from_substats(icon_subs, "Duelist", False, power_score=86.8, intl_maps=20),
            (96, "icon"),
        )
        # Championship teammate with modest box score must stay bounded by their substats (+1 cap).
        modest_subs = {"FRG": 79, "AIM": 74, "STG": 79, "SUP": 78, "CON": 80, "IGL": 56}
        modest_ovr, modest_tier = sim_analytics._ovr_from_substats(
            modest_subs, "Duelist", False, power_score=80.8, intl_maps=20
        )
        self.assertLessEqual(modest_ovr, max(modest_subs.values()) + 1)
        self.assertEqual(modest_tier, "gold")

        # High-IGL captain benefits in OVR vs an identical stat line without IGL duties.
        igl_subs = {"FRG": 68, "AIM": 72, "STG": 84, "SUP": 95, "CON": 91, "IGL": 97}
        igl_ovr, igl_tier = sim_analytics._ovr_from_substats(
            igl_subs, "Controller", True, power_score=84.0, intl_maps=20
        )
        self.assertGreaterEqual(igl_ovr, 90)
        self.assertIn(igl_tier, {"masters", "icon"})

        # Elite international Masters/Champions performer gets elite STG, while regional-only stays low.
        intl_stats, _ = sim_analytics._fifa_substats(
            {"acs": 248, "adr": 158, "hs_pct": 31.5, "kd": 1.24, "apr": 0.34,
             "kast": 75.5, "dpr": 0.65, "rating": 1.21, "win_rate": 0.68,
             "close_wr": 0.64, "intl_maps": 24, "champs_maps": 12,
             "intl_rating": 1.22, "intl_acs": 245, "intl_kast": 77.0, "intl_wins": 17,
             "distinct_maps": 7, "role": "Controller", "power_score": 82.0},
            True,
        )
        self.assertGreaterEqual(intl_stats["STG"], 90)
        reg_stats, _ = sim_analytics._fifa_substats(
            {"acs": 248, "adr": 158, "hs_pct": 31.5, "kd": 1.24, "apr": 0.34,
             "kast": 75.5, "dpr": 0.65, "rating": 1.21, "win_rate": 0.68,
             "close_wr": 0.64, "intl_maps": 0, "champs_maps": 0,
             "distinct_maps": 7, "role": "Controller", "power_score": 60.0},
            False,
        )
        self.assertGreater(intl_stats["FRG"], reg_stats["FRG"])
        self.assertLessEqual(reg_stats["STG"], 63)
        self.assertGreater(intl_stats["STG"], reg_stats["STG"] + 20)

        struggling_intl, _ = sim_analytics._fifa_substats(
            {"acs": 170, "adr": 115, "hs_pct": 21.0, "kd": 0.78, "apr": 0.22,
             "kast": 64.0, "dpr": 0.74, "rating": 0.76, "win_rate": 0.25,
             "close_wr": 0.30, "intl_maps": 4, "champs_maps": 0,
             "intl_rating": 0.65, "intl_acs": 155, "intl_kast": 59.0, "intl_wins": 0,
             "distinct_maps": 4, "role": "Flex", "power_score": 63.0},
            False,
        )
        self.assertLess(struggling_intl["STG"], intl_stats["STG"] - 18)

        full_metrics = {
            "acs": 248, "adr": 158, "hs_pct": 31.5, "kd": 1.24,
            "apr": 0.34, "kast": 75.5,
            "dpr": 0.65, "rating": 1.21, "win_rate": 0.68, "close_wr": 0.64,
            "intl_maps": 18, "champs_maps": 8,
            "intl_rating": 1.18, "intl_acs": 238, "intl_kast": 75.5, "intl_wins": 12,
            "distinct_maps": 7, "role": "Controller", "power_score": 82.0,
        }
        igl_stats, igl_score = sim_analytics._fifa_substats(full_metrics, True)
        secondary_stats, secondary_score = sim_analytics._fifa_substats(
            {**full_metrics, "role": "Initiator"}, False, is_secondary_caller=True
        )
        career_teammate_stats, career_score = sim_analytics._fifa_substats(
            {**full_metrics, "role": "Sentinel"}, False, is_career_igl=True
        )
        non_igl_stats, non_igl_score = sim_analytics._fifa_substats(
            {**full_metrics, "role": "Duelist"}, False
        )
        self.assertEqual(set(igl_stats), {"FRG", "AIM", "STG", "SUP", "CON", "IGL"})
        for val in igl_stats.values():
            self.assertGreaterEqual(val, 55)
            self.assertLessEqual(val, 99)
        self.assertIsNotNone(igl_score)
        self.assertGreaterEqual(igl_score, 78)
        self.assertLessEqual(igl_score, 98)
        self.assertIsNone(secondary_score)
        self.assertGreaterEqual(secondary_stats["IGL"], 73)
        self.assertLessEqual(secondary_stats["IGL"], 86)
        self.assertIsNone(career_score)
        self.assertGreaterEqual(career_teammate_stats["IGL"], 75)
        self.assertLessEqual(career_teammate_stats["IGL"], 90)
        self.assertIsNone(non_igl_score)
        self.assertGreaterEqual(non_igl_stats["IGL"], 54)
        self.assertLessEqual(non_igl_stats["IGL"], 70)
        self.assertGreater(igl_stats["IGL"], non_igl_stats["IGL"])

        sparse_stats, sparse_igl = sim_analytics._fifa_substats({}, False)
        self.assertEqual(set(sparse_stats), {"FRG", "AIM", "STG", "SUP", "CON", "IGL"})
        self.assertIsNone(sparse_igl)
        for key, val in sparse_stats.items():
            self.assertGreaterEqual(val, 54 if key == "IGL" else 55)
            self.assertLessEqual(val, 99)

    def test_team_igl_resolution_selects_one_primary_per_team_season(self):
        entries = [
            {"year": 2021, "team_id": 10, "team": "gambit esports", "pid": 1, "name": "redgar",
             "role": "Controller", "maps": 30, "champs_maps": 10, "apr": 0.34, "kast": 74.0, "fkpr": 0.08},
            {"year": 2021, "team_id": 10, "team": "gambit esports", "pid": 2, "name": "nats",
             "role": "Sentinel", "maps": 30, "champs_maps": 10, "apr": 0.25, "kast": 76.0, "fkpr": 0.09},
            {"year": 2021, "team_id": 10, "team": "gambit esports", "pid": 3, "name": "chronicle",
             "role": "Initiator", "maps": 30, "champs_maps": 10, "apr": 0.31, "kast": 77.0, "fkpr": 0.10},
            {"year": 2025, "team_id": 20, "team": "team liquid", "pid": 2, "name": "nats",
             "role": "Flex", "maps": 25, "champs_maps": 6, "apr": 0.28, "kast": 75.0, "fkpr": 0.08},
            {"year": 2025, "team_id": 20, "team": "team liquid", "pid": 4, "name": "kamo",
             "role": "Duelist", "maps": 25, "champs_maps": 6, "apr": 0.17, "kast": 70.0, "fkpr": 0.16},
            {"year": 2024, "team_id": 30, "team": "unmapped squad", "pid": 5, "name": "duelist1",
             "role": "Duelist", "maps": 28, "champs_maps": 0, "apr": 0.16, "kast": 70.0, "fkpr": 0.18},
            {"year": 2024, "team_id": 30, "team": "unmapped squad", "pid": 6, "name": "caller1",
             "role": "Controller", "maps": 28, "champs_maps": 0, "apr": 0.36, "kast": 75.0, "fkpr": 0.06},
        ]
        resolved = sim_analytics._resolve_team_igls(entries)
        self.assertEqual(resolved[2021, 10], 1)
        self.assertEqual(resolved[2025, 20], 2)
        self.assertEqual(resolved[2024, 30], 6)

    def test_export_limits_rankings_and_rejects_incomplete_replacement(self):
        request = ("player-power-rankings", {"year": ["2022"]}, ("players",))
        data = {"year": 2022, "players": list(range(600))}
        with (
            TemporaryDirectory() as folder,
            patch.object(precompute, "snapshot_requests", return_value=[request]),
            patch.object(web_app, "get_response", return_value=web_app.json_response(200, data)) as response,
        ):
            output = Path(folder) / "snapshots"
            precompute.generate(output)
            snapshot = output / "player-power-rankings-2022.json"
            saved = snapshot.read_bytes()
            with patch.object(web_app, "SNAPSHOTS", output):
                status, body, content_type = asgi_app.get_response("/snapshots/" + snapshot.name, {})
                self.assertEqual(asgi_app.get_response("/snapshots/../app.py", {})[0], 404)
                self.assertEqual((status, body), (200, saved))
                self.assertTrue(content_type.startswith("application/json"))
            self.assertEqual(json.loads(saved), {"year": 2022, "players": list(range(500)), "total": 600})
            response.return_value = web_app.json_response(503, {"error": "Unavailable"})
            with self.assertRaises(RuntimeError):
                precompute.generate(output)
            self.assertEqual(snapshot.read_bytes(), saved)

    def test_home_only_returns_leaders_and_full_counts(self):
        rows = [{"name": str(n), "power_score": 99 - n, "unused": True} for n in range(7)]
        with (
            patch.object(web_app, "team_power_rankings", return_value=rows),
            patch.object(web_app, "player_power_rankings", return_value=rows[:5]),
        ):
            response = json.loads(web_app.get_response("/api/home", {})[1])
        self.assertEqual(response["team_count"], 7)
        self.assertEqual(response["player_count"], 5)
        for key in ("teams", "players"):
            self.assertEqual([row["name"] for row in response[key]], ["0", "1", "2"])
            self.assertNotIn("unused", response[key][0])

    def test_shared_catalog_survives_instance_reset_and_cache_failure(self):
        with (
            patch.dict(os.environ, VERCEL="1", VERCEL_GIT_COMMIT_SHA="test-release"),
            patch("vercel.cache.RuntimeCache") as runtime,
            patch.object(web_app, "player_power_by_season", return_value={}),
            patch.object(web_app, "simulator_catalog", return_value={"players": []}) as catalog,
        ):
            cache = runtime.return_value
            cache.get.return_value = None
            expected = web_app.simulator_payload()
            key, body, options = cache.set.call_args.args
            self.assertEqual(key, "test-release:simulator")
            self.assertEqual(options["ttl"], 21600)
            web_app.clear_caches()
            cache.get.return_value = body
            self.assertEqual(web_app.simulator_payload(), expected)
            catalog.assert_called_once()
            web_app.clear_caches()
            cache.get.side_effect = OSError("cache offline")
            with self.assertLogs("src.web.read_models", level="WARNING"):
                self.assertEqual(web_app.simulator_payload(), expected)
            self.assertEqual(catalog.call_count, 2)

    def test_simulator_payload_caches_and_clears(self):
        sample = {"regions": ("Pacific",), "players": [], "teams": [], "maps": [], "comps": {}, "agents": {}}
        with (
            patch.object(web_app, "player_power_by_season", return_value={2026: []}) as mock_power,
            patch.object(web_app, "simulator_catalog", return_value=sample) as mock_cat,
        ):
            first = web_app.get_response("/api/simulator", {})
            second = web_app.get_response("/api/simulator", {})
            self.assertEqual(first[0], 200)
            self.assertEqual(first, second)
            self.assertEqual(mock_power.call_count, 1)
            self.assertEqual(mock_cat.call_count, 1)

            web_app.clear_caches()
            web_app.get_response("/api/simulator", {})
            self.assertEqual(mock_power.call_count, 2)
            self.assertEqual(mock_cat.call_count, 2)

    def test_bundled_asset_fallback_resolves_local_images(self):
        self.assertEqual(
            web_app._resolve_local_asset("players", 7883, None),
            "/assets/players/7883_67a4c0f02c6a5.png",
        )
        self.assertEqual(
            web_app._resolve_local_asset("players", 383, None),
            "/assets/players/383_prosettings.webp",
        )
        self.assertEqual(
            web_app._resolve_local_asset("teams", 15327, None),
            "/assets/teams/15327_69ea66a9d008c.png",
        )
        self.assertIsNone(web_app._resolve_local_asset("players", 999999999, None))


if __name__ == "__main__":
    unittest.main()
