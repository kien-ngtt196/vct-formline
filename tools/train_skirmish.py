"""Train the Tactical Lab's ten bot policies on a selected radar."""

import argparse
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import json
import subprocess
import sys

from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
OTHER_MAPS = ("Abyss", "Ascent", "Bind", "Breeze", "Corrode", "Fracture", "Haven",
              "Icebox", "Lotus", "Pearl", "Split", "Summit")


def train(name, sweeps, seed, mode="movement"):
    radar = ROOT / "vct_images/radar" / f"{name.lower()}.png"
    with Image.open(radar) as image:
        pixels = image.convert("RGBA").resize((100, 100), Image.Resampling.BILINEAR)
        terrain = [int(a > 92 and (name != "Bind" or max(r, g, b) - min(r, g, b) < 70))
                   for r, g, b, a in pixels.getdata()]
    process = subprocess.run(
        ["node", "tools/train_skirmish.cjs", str(sweeps), str(seed), name, mode],
        cwd=ROOT,
        input=json.dumps(terrain),
        text=True,
        check=False,
    )
    return process.returncode


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("sweeps", type=int, nargs="?", default=3)
    parser.add_argument("seed", type=int, nargs="?", default=4512)
    parser.add_argument("--map", choices=("Sunset", *OTHER_MAPS, "others", "all"), default="Sunset")
    parser.add_argument("--utility", action="store_true", help="Fit cast timing using the current movement checkpoint")
    parser.add_argument("--smokes", action="store_true", help="Fit smoke decisions by site and situation")
    args = parser.parse_args()
    mode = "smokes" if args.smokes else "utility" if args.utility else "movement"
    if args.map not in ("all", "others"):
        return train(args.map, args.sweeps, args.seed, mode)
    names = (*OTHER_MAPS, "Sunset") if args.map == "all" else OTHER_MAPS
    with ThreadPoolExecutor(max_workers=6) as pool:
        batches = [pool.submit(train, name, args.sweeps, args.seed, mode) for name in names]
        return max(batch.result() for batch in batches)


if __name__ == "__main__":
    sys.exit(main())
