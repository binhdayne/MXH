"""Draw a reproducible stratified sample for independent edge review."""
import csv
import json
import random
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
data = json.loads((ROOT / "dist/graph.json").read_text(encoding="utf8"))
names = {node["id"]: node["name"] for node in data["nodes"]}
groups = defaultdict(list)
for edge in data["edges"]:
    groups[edge["relation"]].append(edge)
rng = random.Random(1945)
with (ROOT / "evaluation/graph_sample.csv").open("w", newline="", encoding="utf-8-sig") as stream:
    writer = csv.writer(stream)
    writer.writerow(["id", "relation", "population", "sample", "source", "target", "sign", "year", "start_year", "end_year", "url", "evidence", "review_A", "review_B", "consensus"])
    for relation, edges in sorted(groups.items()):
        size = min(len(edges), 50)
        for edge in rng.sample(sorted(edges, key=lambda item: item["id"]), size):
            writer.writerow([edge["id"], relation, len(edges), size, names[edge["source"]], names[edge["target"]],
                             edge.get("sign"), edge.get("year"), edge.get("start_year"), edge.get("end_year"),
                             edge["wiki_url"], edge.get("evidence"), "", "", ""])
