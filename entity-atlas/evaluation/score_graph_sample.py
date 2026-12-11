"""Score the adjudicated stratified sample against the exact snapshot."""
import argparse
import csv
import json
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

def score(rows, edges):
    by_id = {edge["id"]: edge for edge in edges}
    population = Counter(edge["relation"] for edge in edges)
    groups = defaultdict(list)
    seen = set()
    agreed = 0
    for row in rows:
        edge = by_id.get(row["id"])
        if not edge or edge["relation"] != row["relation"] or row["id"] in seen:
            raise ValueError("ID sai, trùng hoặc snapshot đã đổi.")
        seen.add(row["id"])
        if any(row[field].strip() not in {"0","1"} for field in ("review_A","review_B","consensus")):
            raise ValueError("Cần điền đủ 0 hoặc 1 cho hai người duyệt và kết luận.")
        if int(row["population"]) != population[row["relation"]]:
            raise ValueError("Quy mô loại cạnh đã thay đổi.")
        groups[row["relation"]].append(int(row["consensus"]))
        agreed += row["review_A"].strip() == row["review_B"].strip()
    if any(len(groups[k]) != min(50,n) for k,n in population.items()):
        raise ValueError("Mẫu thiếu bản ghi hoặc thiếu loại quan hệ.")
    rates = {k: sum(v)/len(v) for k,v in groups.items()}
    return {"sample": len(rows), "agreement": agreed/len(rows), "precision_by_type": rates,
            "weighted_precision": sum(rates[k]*n for k,n in population.items())/len(edges)}

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("sample", type=Path)
    args = parser.parse_args()
    edges = json.loads((ROOT/"dist/graph.json").read_text(encoding="utf8"))["edges"]
    with args.sample.open(encoding="utf-8-sig",newline="") as stream:
        try:
            result = score(list(csv.DictReader(stream)),edges)
        except ValueError as error:
            parser.exit(2,str(error)+"\n")
    print(json.dumps(result,ensure_ascii=False,indent=2))
