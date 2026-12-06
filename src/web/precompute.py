"""Generate public website data before Vercel promotes a deployment."""
import json
import os
from pathlib import Path
from tempfile import TemporaryDirectory

from src.web import app

OUTPUT = app.SNAPSHOTS
SEASONS = range(2021, 2027)


def snapshot_requests():
    yield "simulator", {}, ("players", "teams", "maps", "agents", "comps", "regions")
    yield "home", {}, ("players", "teams", "player_count", "team_count")
    for year in reversed(SEASONS):
        for name, field in (("power-rankings", "teams"), ("player-power-rankings", "players"),
                            ("events", "events")):
            yield name, {"year": [str(year)]}, (field,)


def generate(output):
    output.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(dir=output.parent) as temp:
        for name, query, required in snapshot_requests():
            path = f"/api/{name}"
            status, body, _ = app.get_response(path, query)
            data = json.loads(body)
            if status != 200 or not all(data.get(field) for field in required):
                raise RuntimeError(f"Invalid snapshot for {path} {query} (HTTP {status})")
            if query and data.get("year") != int(query["year"][0]):
                raise RuntimeError(f"Wrong season returned for {path} {query}")
            if name in ("power-rankings", "player-power-rankings"):
                field = required[0]
                limit = 100 if field == "teams" else 500
                data["total"] = len(data[field])
                data[field] = data[field][:limit]
                body = app.json_response(200, data)[1]
            filename = app.snapshot_name(path, query)
            (Path(temp) / filename).write_bytes(body)
            print(f"Prepared {filename} ({len(body):,} bytes)", flush=True)
        for source in Path(temp).iterdir():
            source.replace(output / source.name)


if __name__ == "__main__":
    if os.getenv("VERCEL") == "1" and not os.getenv("DATABASE_URL"):
        if os.getenv("VERCEL_ENV") == "production":
            raise RuntimeError("Production snapshots require DATABASE_URL")
        print("Preview without a database, using API routes.")
    else:
        # Always calculate from source, even when rebuilding the same commit.
        os.environ.pop("VERCEL", None)
        generate(OUTPUT)
