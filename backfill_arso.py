import json
import os
import re
import urllib.request
from datetime import datetime, timedelta, timezone
from html.parser import HTMLParser

ARSO_BASE = "https://www.arso.gov.si/vode/podatki/amp/"
ARSO_XML_URL = "https://www.arso.gov.si/xml/vode/hidro_podatki_zadnji.xml"
DATA_DIR = "data"
HISTORY_FILE = os.path.join(DATA_DIR, "history.json")
MAX_DAYS = 7

# Known ARSO station IDs; script also auto-discovers missing IDs from ARSO XML
KNOWN_IDS = {
    "medno": "H3530",
    "sentjakob": "H3570",
}

TARGET_MATCH = {
    "okroglo": ("sava", "okroglo"),
    "medno": ("sava", "medno"),
    "suha": ("sora", "suha"),
    "sentjakob": ("sava", "šentjakob"),
    "kranj_kokra": ("kokra", "kranj"),
}


class TableParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.in_row = False
        self.in_cell = False
        self.rows = []
        self.cur_row = []
        self.cur_cell = []

    def handle_starttag(self, tag, attrs):
        if tag == "tr":
            self.in_row = True
            self.cur_row = []
        elif tag in ("td", "th") and self.in_row:
            self.in_cell = True
            self.cur_cell = []

    def handle_endtag(self, tag):
        if tag in ("td", "th") and self.in_cell:
            self.in_cell = False
            self.cur_row.append(" ".join("".join(self.cur_cell).split()))
        elif tag == "tr" and self.in_row:
            self.in_row = False
            if self.cur_row:
                self.rows.append(self.cur_row)

    def handle_data(self, data):
        if self.in_cell:
            self.cur_cell.append(data)


def fetch_url(url):
    req = urllib.request.Request(
        url,
        headers={"User-Agent": "SavaMednoMonitor/1.0 (GitHub Pages)"},
    )
    with urllib.request.urlopen(req, timeout=25) as resp:
        return resp.read().decode("utf-8", errors="replace")


def discover_station_ids():
    ids = dict(KNOWN_IDS)
    try:
        import xml.etree.ElementTree as ET
        xml_text = fetch_url(ARSO_XML_URL)
        root = ET.fromstring(xml_text)
        for postaja in root.findall(".//postaja"):
            sifra = (postaja.attrib.get("sifra") or "").strip()
            if not sifra:
                continue
            reka = (postaja.findtext("reka") or "").lower()
            ime = (postaja.findtext("merilno_mesto") or "").lower()
            for key, (river_kw, name_kw) in TARGET_MATCH.items():
                if river_kw in reka and (name_kw in ime or name_kw.replace("š", "s") in ime):
                    ids[key] = f"H{sifra}" if not sifra.startswith("H") else sifra
    except Exception as e:
        print(f"Warning: could not auto-discover all station IDs: {e}")
    return ids


def parse_float(val):
    if not val:
        return None
    m = re.search(r"-?\d+(?:[.,]\d+)?", val)
    if not m:
        return None
    try:
        return float(m.group(0).replace(",", "."))
    except ValueError:
        return None


def parse_arso_datetime(text):
    # Matches formats like "20.12.2026 14:30" or "2026-12-20 14:30"
    m = re.search(r"(\d{1,2})\.(\d{1,2})\.(\d{4})\s+(\d{1,2}):(\d{2})", text)
    if m:
        d, mo, y, h, mi = map(int, m.groups())
        # ARSO tables are in CET (UTC+1) in winter; store as UTC-like ISO for consistent charting
        dt_local = datetime(y, mo, d, h, mi, tzinfo=timezone(timedelta(hours=1)))
        return dt_local.astimezone(timezone.utc)
    return None


def fetch_7day_table(station_id):
    url = f"{ARSO_BASE}{station_id}_t_7.html"
    try:
        html = fetch_url(url)
    except Exception as e:
        print(f"Failed {url}: {e}")
        return {}

    parser = TableParser()
    parser.feed(html)
    records = {}

    for row in parser.rows:
        if len(row) < 3:
            continue
        dt = parse_arso_datetime(row[0])
        if not dt:
            continue
        # Round to nearest 30 minutes to keep history.json compact
        minute_bucket = 0 if dt.minute < 30 else 30
        dt_bucket = dt.replace(minute=minute_bucket, second=0, microsecond=0)
        ts_iso = dt_bucket.isoformat()

        # Typical ARSO columns: Date/Time | Level (cm) | Flow (m3/s) | Temp (C)
        level = parse_float(row[1]) if len(row) > 1 else None
        flow = parse_float(row[2]) if len(row) > 2 else None
        temp = parse_float(row[3]) if len(row) > 3 else None

        records[ts_iso] = {
            "level_cm": level,
            "flow_m3s": flow,
            "temp_c": temp,
            "status": "online" if (level is not None or flow is not None) else "offline",
        }
    return records


def main():
    os.makedirs(DATA_DIR, exist_ok=True)
    station_ids = discover_station_ids()
    print("Using station IDs:", station_ids)

    merged = {}
    # Load existing history if present
    if os.path.exists(HISTORY_FILE):
        try:
            with open(HISTORY_FILE, "r", encoding="utf-8") as f:
                for entry in json.load(f):
                    ts = entry.get("timestamp")
                    if ts:
                        merged[ts] = entry
        except Exception:
            pass

    all_keys = list(TARGET_MATCH.keys())
    for key, sid in station_ids.items():
        print(f"Fetching 7-day history for {key} ({sid})...")
        recs = fetch_7day_table(sid)
        print(f"  -> got {len(recs)} bucketed points")
        for ts_iso, data in recs.items():
            if ts_iso not in merged:
                merged[ts_iso] = {
                    "timestamp": ts_iso,
                    "stations": {
                        k: {"level_cm": None, "flow_m3s": None, "temp_c": None, "status": "offline"}
                        for k in all_keys
                    },
                }
            merged[ts_iso]["stations"][key] = data

    cutoff = datetime.now(timezone.utc) - timedelta(days=MAX_DAYS)
    history = []
    for ts_iso in sorted(merged.keys()):
        try:
            dt = datetime.fromisoformat(ts_iso)
            if dt.tzinfo is None:
                dt = dt.replace(tzinfo=timezone.utc)
            if dt >= cutoff:
                history.append(merged[ts_iso])
        except Exception:
            continue

    with open(HISTORY_FILE, "w", encoding="utf-8") as f:
        json.dump(history, f, indent=2)

    print(f"Done. Wrote {len(history)} total snapshots to {HISTORY_FILE}.")


if __name__ == "__main__":
    main()
