import json
import os
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timedelta, timezone

ARSO_XML_URL = "https://www.arso.gov.si/xml/vode/hidro_podatki_zadnji.xml"
DATA_DIR = "data"
HISTORY_FILE = os.path.join(DATA_DIR, "history.json")
MAX_DAYS = 7

# Station name fragments to match in ARSO XML (case-insensitive)
TARGET_STATIONS = {
    "okroglo": {"label": "Sava - Okroglo", "match": ["okroglo"]},
    "medno": {"label": "Sava - Medno", "match": ["medno"]},
    "suha": {"label": "Sora - Suha", "match": ["suha"]},
    "sentjakob": {"label": "Sava - Šentjakob", "match": ["šentjakob", "sentjakob"]},
    "kranj_kokra": {"label": "Kokra - Kranj", "match": ["kranj"]},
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
        combined = f"{reka} {ime}"

        for key, cfg in TARGET_STATIONS.items():
            # Ensure Kokra Kranj doesn't accidentally match Sava Kranj
            if key == "kranj_kokra" and "kokra" not in reka:
                continue
            if key in ("okroglo", "medno", "sentjakob") and "sava" not in reka:
                continue
            if key == "suha" and "sora" not in reka:
                continue

            if any(m in combined for m in cfg["match"]):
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

    # Avoid duplicate timestamps if re-run quickly
    if not history or history[-1].get("timestamp") != snapshot["timestamp"]:
        history.append(snapshot)

    save_history(history)
    print(f"Saved snapshot at {snapshot['timestamp']}. Total entries: {len(history)}")


if __name__ == "__main__":
    main()
