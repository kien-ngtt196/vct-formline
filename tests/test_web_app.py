import os
import unittest
from unittest.mock import MagicMock, patch

from starlette.requests import Request

import app as asgi_app
from src.web import app as web_app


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


if __name__ == "__main__":
    unittest.main()
