"""Cache public season aggregates across Vercel function instances."""
import logging
import os

LOG = logging.getLogger(__name__)


def shared_json(name, ttl, build):
    release = os.getenv("VERCEL_GIT_COMMIT_SHA")
    if not release or os.getenv("VERCEL") != "1":
        return build()

    key = f"{release}:{name}"
    try:
        from vercel.cache import RuntimeCache

        cache = RuntimeCache()
        value = cache.get(key)
        if isinstance(value, str):
            return 200, value.encode("utf-8"), "application/json; charset=utf-8"
    except Exception:
        LOG.warning("Runtime cache read unavailable for %s", name)
        return build()

    response = build()
    if response[0] == 200:
        try:
            cache.set(key, response[1].decode("utf-8"), {"ttl": ttl, "name": name})
        except Exception:
            LOG.warning("Runtime cache write unavailable for %s", name)
    return response
