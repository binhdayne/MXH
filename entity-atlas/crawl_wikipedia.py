"""Collect named relations from Wikipedia infoboxes and locally readable article leads."""
import json
import re
import time
from pathlib import Path
from urllib.parse import quote, unquote, urlsplit
from urllib.request import Request, urlopen
from lxml import html

DIST = Path(__file__).resolve().parent / "dist"
AGENT = "EntityAtlasStudent/1.0 (https://github.com/binhdayne/MXH)"
# New event titles and the year at which the event began.
BATTLES = [
 ("Battle_of_Kursk", "Trận Kursk", 1943), ("Battle_of_Berlin", "Trận Berlin", 1945),
 ("Battle_of_Iwo_Jima", "Trận Iwo Jima", 1945), ("Battle_of_Okinawa", "Trận Okinawa", 1945),
 ("Battle_of_the_Coral_Sea", "Trận biển Coral", 1942), ("Battle_of_Leyte_Gulf", "Trận vịnh Leyte", 1944),
 ("Battle_of_Singapore", "Trận Singapore", 1942), ("Battle_of_Hong_Kong", "Trận Hồng Kông", 1941),
 ("Battle_of_the_Bulge", "Trận Ardennes", 1944), ("Battle_of_Monte_Cassino", "Trận Monte Cassino", 1944),
 ("Battle_of_Moscow", "Trận Moskva", 1941), ("Siege_of_Leningrad", "Cuộc vây hãm Leningrad", 1941),
 ("Battle_of_France", "Trận chiến nước Pháp", 1940), ("Warsaw_Uprising", "Khởi nghĩa Warszawa", 1944),
 ("Battle_of_Imphal", "Trận Imphal", 1944), ("Battle_of_Kohima", "Trận Kohima", 1944),
 ("Battle_of_Java_Sea", "Trận biển Java", 1942), ("Battle_of_Crete", "Trận Crete", 1941),
 ("Operation_Bagration", "Chiến dịch Bagration", 1944), ("Operation_Market_Garden", "Chiến dịch Market Garden", 1944),
 ("Battle_of_Wake_Island", "Trận đảo Wake", 1941), ("Battle_of_Saipan", "Trận Saipan", 1944),
 ("Battle_of_Tarawa", "Trận Tarawa", 1943), ("Battle_of_Manila_(1945)", "Trận Manila năm 1945", 1945),
]
OTHER = [
 ("Anne_Frank","Anne Frank","Person"), ("The_Diary_of_a_Young_Girl","Nhật ký Anne Frank","Document"),
 ("Bletchley_Park","Bletchley Park","Place"), ("Alan_Turing","Alan Turing","Person"),
 ("Enigma_machine","Máy mật mã Enigma","Technology"), ("Manhattan_Project","Dự án Manhattan","Project"),
 ("Vietnamese_famine_of_1944–1945","Nạn đói Việt Nam 1944–1945","Crisis"),
 ("Viet_Minh","Việt Minh","Organization"), ("Rationing_in_the_United_Kingdom","Chế độ phân phối theo khẩu phần ở Anh","Policy"),
 ("United_Nations_Charter","Hiến chương Liên Hợp Quốc","Document"),
]
def read(name):
    return json.loads((DIST / name).read_text(encoding="utf8"))

def fetch(url):
    for attempt in range(3):
        try:
            with urlopen(Request(url, headers={"User-Agent": AGENT}), timeout=18) as response:
                return html.fromstring(response.read(), parser=html.HTMLParser(encoding="utf-8"))
        except OSError:
            if attempt == 2: raise
            time.sleep(1 + attempt)

def lead(doc):
    for p in doc.xpath('//div[contains(@class,"mw-parser-output")]/p | //section[@data-mw-section-id="0"]/p'):
        for ref in p.xpath('.//sup'): ref.drop_tree()
        text = " ".join(p.text_content().split())
        if len(text) > 65:
            return text[:900].rsplit(" ",1)[0]+"…" if len(text)>900 else text
    return ""

def scrape(seed):
    page, name, kind, year = seed
    url = "https://en.wikipedia.org/wiki/" + quote(page)
    doc = fetch(url)
    revisions = doc.xpath('//a[contains(@href,"oldid=")]/@href')
    rev = re.search(r'oldid=(\d+)', revisions[0]) if revisions else None
    source = "https://en.wikipedia.org/wiki/Special:PermanentLink/"+rev[1] if rev else url
    summary, summary_url = lead(doc), source
    translations = doc.xpath('//*[@hreflang="vi"]/@href')
    if translations and translations[0].startswith("https://vi.wikipedia.org/wiki/"):
        try:
            vi = lead(fetch(quote(unquote(translations[0]), safe=":/()_")))
            if vi: summary, summary_url = vi, translations[0]
        except OSError:
            pass
    records = {}
    tables = doc.xpath('//table[contains(concat(" ", normalize-space(@class)," ")," infobox ")]')
    field = ""
    for row in (tables[0].xpath('./tbody/tr | ./tr') if tables else []):
        headers = row.xpath('./th')
        if headers: field = " ".join(headers[0].text_content().lower().split())
        if field not in {"commanders and leaders","commanders","author","authors"}: continue
        for link in row.xpath('./td//a[@title]'):
            href = link.get("href","")
            path = unquote(urlsplit(href).path)
            label = link.get("title","").strip()
            if not path.startswith("/wiki/") or ":" in path or not link.text_content().strip(): continue
            if not label or label.lower() in {"killed in action","prisoner of war","wounded in action","missing in action","surrender (military)"}: continue
            relation = "WROTE" if field.startswith("author") else "COMMANDED_AT"
            if relation=="COMMANDED_AT" and kind!="Event": continue
            records[(path,relation)] = dict(page=path[6:],name=label,relation=relation,field=field)
    return dict(page=page,name=name,kind="Wartime"+kind,year=year,source=source,summary=summary,
                summary_url=summary_url,relations=list(records.values()))

def biography(page):
    url="https://en.wikipedia.org/wiki/"+quote(page)
    try:
        doc=fetch(url)
    except OSError as exc:
        print("Skipped",page,str(exc),flush=True)
        return None
    birth=doc.xpath('//*[contains(concat(" ",normalize-space(@class)," ")," bday ")] | //a[contains(@href,"Category:") and contains(@href,"_births")]')
    if not birth:
        return None
    return {"summary":lead(doc),"summary_url":url}

def retain_people(records, pool):
    pages=sorted({fact["page"] for row in records for fact in row["relations"]})
    persons=dict(zip(pages,pool.map(biography,pages)))
    for row in records:
        row["relations"]=[dict(fact,**persons[fact["page"]]) for fact in row["relations"] if persons[fact["page"]]]

def main():
    seeds = [(p,n,"Event",y) for p,n,y in BATTLES]+[(p,n,k,None) for p,n,k in OTHER]
    for event in read("battles.json")+read("historical-expansion.json"):
        page = unquote(urlsplit(event["source"]).path.split("/wiki/")[1])
        seeds.append((page,event["title"],"Event",int(event["start"][:4])))
    from concurrent.futures import ThreadPoolExecutor
    with ThreadPoolExecutor(max_workers=3) as pool:
        records = list(pool.map(scrape,seeds))
        retain_people(records,pool)
    target=DIST/"wiki-crawl.json"
    temp=target.with_suffix(".tmp")
    temp.write_text(json.dumps(records,ensure_ascii=False,indent=2),encoding="utf8")
    temp.replace(target)
    print(len(records),"articles,",sum(len(r["relations"]) for r in records),"infobox records")

if __name__=="__main__":
    main()
