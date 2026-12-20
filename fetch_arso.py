import json
import os
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timedelta, timezone

ARSO_XML_URL = "https://www.arso.gov.si/xml/vode/hidro_podatki_zadnji.xml"
DATA_DIR = "data"
HISTORY_FILE = os.path.join(DATA_DIR, "history.json")
MAX_DAYS = 7

TARGET_STATIONS = {
    "okroglo": {"label": "Sava - Okroglo", "river": "sava", "match": ["okroglo"]},
    "medno": {"label": "Sava - Medno", "river": "sava", "match": ["medno"]},
    "suha": {"label": "Sora - Suha", "river": "sora", "match": ["suha"]},
    "sentjakob": {"label": "Sava - Šentjakob", "river": "sava", "match": ["šentjakob", "sentjakob"]},
    "kranj_kokra": {"label": "Kokra - Kranj", "river": "kokra", "match": ["kranj"]},
}


def parse_float(val):
    if val is None:
        return None
    s = val.strip().replace(",", ".")
    if not s or s == "-":
        return None
    try:
        return float(s)
    except ValueError:
        return None


def fetch_arso_snapshot():
    req = urllib.request.Request(
        ARSO_XML_URL,
        headers={"User-Agent": "SavaMednoMonitor/1.0 (GitHub Pages)"},
    )
    with urllib.request.urlopen(req, timeout=20) as resp:
        xml_bytes = resp.read()

    root = ET.fromstring(xml_bytes)
    now_iso = datetime.now(timezone.utc).isoformat()
    snapshot = {"timestamp": now_iso, "stations": {}}

    for key in TARGET_STATIONS:
        snapshot["stations"][key] = {
            "level_cm": None,
            "flow_m3s": None,
            "temp_c": None,
            "status": "offline",
        }

    for postaja in root.findall(".//postaja"):
        ime = (postaja.findtext("merilno_mesto") or "").lower()
        reka = (postaja.findtext("reka") or "").lower()

        for key, cfg in TARGET_STATIONS.items():
            if cfg["river"] not in reka:
                continue
            if any(m in ime for m in cfg["match"]):
                level = parse_float(postaja.findtext("vodostaj"))
                flow = parse_float(postaja.findtext("pretok"))
                temp = parse_float(postaja.findtext("temp_vode"))

                snapshot["stations"][key] = {
                    "level_cm": level,
                    "flow_m3s": flow,
                    "temp_c": temp,
                    "status": "online" if (level is not None or flow is not None) else "offline",
                }
                break

    return snapshot


def load_history():
    if not os.path.exists(HISTORY_FILE):
        return []
    try:
        with open(HISTORY_FILE, "r", encoding="utf-8") as f:
            data = json.load(f)
            return data if isinstance(data, list) else []
    except Exception:
        return []


def save_history(history):
    os.makedirs(DATA_DIR, exist_ok=True)
    cutoff = datetime.now(timezone.utc) - timedelta(days=MAX_DAYS)
    filtered = []
    for entry in history:
        try:
            ts = datetime.fromisoformat(entry["timestamp"])
            if ts.tzinfo is None:
                ts = ts.replace(tzinfo=timezone.utc)
            if ts >= cutoff:
                filtered.append(entry)
        except Exception:
            continue

    with open(HISTORY_FILE, "w", encoding="utf-8") as f:
        json.dump(filtered, f, indent=2)


def main():
    snapshot = fetch_arso_snapshot()
    history = load_history()

    if not history or history[-1].get("timestamp") != snapshot["timestamp"]:
        history.append(snapshot)

    save_history(history)
    print(f"Saved Medno snapshot at {snapshot['timestamp']}. Total entries: {len(history)}")


if __name__ == "__main__":
    main()
