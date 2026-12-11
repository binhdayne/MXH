"""Merge the sourced history catalogue into the existing Atlas snapshot."""
import json
from pathlib import Path

DIST = Path(__file__).resolve().parent / "dist"
METHOD = "historical_catalog"
GOVERNMENTS = {
    "US": "United States", "UK": "United Kingdom", "SU": "Soviet Union",
    "DE": "Nazi Germany", "IT": "Kingdom of Italy", "JP": "Empire of Japan",
    "CN": "Republic of China (Nationalist government)", "PL39": "Đệ nhị Cộng hòa Ba Lan",
    "FR": "Đệ tam Cộng hòa Pháp", "DRV": "Việt Nam Dân chủ Cộng hòa",
}
NEW_GOVERNMENTS = {
    "PL39": "Second_Polish_Republic", "FR": "French_Third_Republic",
    "DRV": "Democratic_Republic_of_Vietnam",
}
BATTLE_ACTORS = {
    "britain": ["UK", "DE", "IT"], "midway": ["US", "JP"],
    "stalingrad": ["DE", "SU"], "normandy": ["US", "UK", "DE"],
}

def read(name):
    return json.loads((DIST / name).read_text(encoding="utf8"))

def merge(snapshot, history, battles, topics, articles):
    nodes = [node for node in snapshot["nodes"] if node.get("method") != METHOD]
    edges = [edge for edge in snapshot["edges"] if edge.get("method") != METHOD]
    by_name = {node["name"]: node for node in nodes}
    def add_node(slug, name, kind, **properties):
        if name not in by_name:
            node = dict(id=f"history:{slug}", name=name, kind=kind, method=METHOD, **properties)
            nodes.append(node)
            by_name[name] = node
        elif by_name[name]["kind"] != kind:
            raise ValueError(f"Incompatible entity {name}")
        return by_name[name]["id"]

    for code, title in NEW_GOVERNMENTS.items():
        add_node(f"government:{code.lower()}", GOVERNMENTS[code], "WartimeGovernment",
                 country=code, originalName=title.replace("_", " "), wiki_title=title)
    speaker = add_node("person:ho-chi-minh", "Hồ Chí Minh", "WartimePolitician",
                       country="VN", wiki_title="Ho_Chi_Minh", originalName="Ho Chi Minh")

    for entry in [*battles, *history]:
        slug, start, end = entry["slug"], entry["start"], entry["end"]
        place = add_node(f"place:{slug}", entry["place"], "WartimePlace",
                         country=entry["host"], lat=entry["lat"], lon=entry["lon"])
        event = add_node(f"event:{slug}", entry["title"], "WartimeEvent",
                         country=entry["host"], year=int(start[:4]), category=entry.get("category", "battle"))
        def add_edge(source, target, relation, suffix):
            edges.append(dict(id=f"history:edge:{slug}:{suffix}", source=source, target=target,
                              relation=relation, sign=None, symmetric=False, category="historical_context",
                              year=int(start[:4]), start_year=int(start[:4]), end_year=int(end[:4]),
                              start_date=start, end_date=end, event=entry["title"],
                              wiki_url=entry["source"], reference_url=entry.get("reference"),
                              evidence=entry["summary"], method=METHOD, human_review_pending=True))
        add_edge(event, place, "OCCURRED_AT", "place")
        for code in BATTLE_ACTORS.get(slug, entry["participants"]):
            add_edge(by_name[GOVERNMENTS[code]]["id"], event, "PARTICIPATED_IN", code.lower())
        if entry.get("speaker"):
            add_edge(speaker, event, "PROCLAIMED_AT", "speaker")

    from urllib.parse import quote
    for topic in topics:
        url = "https://en.wikipedia.org/wiki/" + quote(topic["page"], safe="_")
        identifiers = {name: node["id"] for name, node in by_name.items()}
        for item in topic["nodes"]:
            identifiers[item["slug"]] = add_node("topic:" + item["slug"], item["name"], item["kind"], wiki_url=url)
        for record in topic["edges"]:
            source, target = identifiers[record["source"]], identifiers[record["target"]]
            relation = record["relation"]
            edges.append(dict(id=f"history:fact:{source}:{relation}:{target}", source=source, target=target,
                              relation=relation, category="historical_context", method=METHOD,
                              sign=None, symmetric=False, year=record["start_year"], wiki_url=url,
                              start_year=record["start_year"], end_year=record["end_year"],
                              evidence=record["evidence"], human_review_pending=True))

    # Reuse established entity IDs when the article identifies an existing node.
    for article in articles:
        event_id = add_node("wiki:" + quote(article["page"], safe=""), article["name"], article["kind"])
        entity = by_name[article["name"]]
        entity.update(summary=article["summary"], summary_url=article["summary_url"],
                      article_url=article["source"])
        if article["year"] is not None:
            entity["year"] = article["year"]
        for fact in article["relations"]:
            person = by_name.get(fact["name"])
            if person is None:
                person_id = add_node("wiki:" + quote(fact["page"], safe=""), fact["name"], "WartimePerson",
                                     article_url="https://en.wikipedia.org/wiki/" + quote(fact["page"]))
            else:
                person_id = person["id"]
            person_node = by_name[fact["name"]]
            if not person_node.get("summary"):
                person_node.update(summary=fact["summary"], summary_url=fact["summary_url"])
            key = (person_id, fact["relation"], event_id)
            if any((e["source"], e["relation"], e["target"]) == key for e in edges):
                continue
            edges.append(dict(id=f"history:wiki:{person_id}:{fact['relation']}:{event_id}",
                              source=person_id,target=event_id,relation=fact["relation"],
                              sign=None,symmetric=False,category="historical_context",year=None,
                              section="Infobox",locator=fact["field"],wiki_url=article["source"],
                              evidence=f"{article['name']} · {fact['field']} · {fact['name']}",
                              method=METHOD,human_review_pending=True))

    if len({node["id"] for node in nodes}) != len(nodes) or len({edge["id"] for edge in edges}) != len(edges):
        raise ValueError("Duplicate historical IDs")
    from urllib.parse import urlsplit
    for edge in edges:
        source_url = urlsplit(edge.get("wiki_url") or "")
        if source_url.scheme != "https" or source_url.hostname not in {"vi.wikipedia.org", "en.wikipedia.org"}:
            raise ValueError(f"Cạnh thiếu nguồn Wikipedia: {edge['id']}")
    return {"nodes": nodes, "edges": edges}

if __name__ == "__main__":
    graph = merge(read("graph.json"), read("historical-expansion.json"), read("battles.json"), read("wiki-topics.json"), read("wiki-crawl.json"))
    (DIST / "graph.json").write_text(json.dumps(graph, ensure_ascii=False), encoding="utf8")
    print(len(graph["nodes"]), "nodes and", len(graph["edges"]), "edges before metric recomputation")
