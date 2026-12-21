import json
from pathlib import Path


def benchmark():
    return json.loads(Path(__file__).with_name("benchmark.json").read_text())
