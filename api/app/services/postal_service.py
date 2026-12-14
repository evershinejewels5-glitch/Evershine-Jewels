"""Postal code lookup service for auto-filling City and State in admin settings."""

import json
import re
from urllib.error import URLError
from urllib.request import Request, urlopen

_PIN_RE = re.compile(r"^\d{6}$")
_CITY_SUFFIX_RE = re.compile(
    r"\s+(Municipal Corporation|City Corporation|Metropolitan Area|District)$",
    re.IGNORECASE,
)


def _clean_place_name(raw: str | None) -> str:
    if not raw:
        return ""
    return _CITY_SUFFIX_RE.sub("", raw.strip()).strip()


def _lookup_nominatim(postal_code: str) -> tuple[str, str]:
    url = (
        f"https://nominatim.openstreetmap.org/search"
        f"?postalcode={postal_code}&country=India&format=json&addressdetails=1&limit=1"
    )
    req = Request(url, headers={"User-Agent": "EvershineJewels/1.0"})
    with urlopen(req, timeout=5) as resp:
        data = json.loads(resp.read().decode("utf-8"))
    if not isinstance(data, list) or not data:
        return "", ""
    addr = data[0].get("address") or {}
    city = _clean_place_name(
        addr.get("city")
        or addr.get("town")
        or addr.get("village")
        or addr.get("state_district")
        or addr.get("county")
    )
    state = (addr.get("state") or "").strip()
    return city, state


def _lookup_zippopotam(postal_code: str) -> tuple[str, str]:
    url = f"https://api.zippopotam.us/in/{postal_code}"
    req = Request(url, headers={"User-Agent": "EvershineJewels/1.0"})
    with urlopen(req, timeout=5) as resp:
        data = json.loads(resp.read().decode("utf-8"))
    places = data.get("places") or []
    if not places:
        return "", ""
    first = places[0]
    city = _clean_place_name(first.get("place name"))
    state = (first.get("state") or "").strip()
    return city, state


def lookup_indian_postal_code(postal_code: str) -> dict[str, str | bool]:
    """Resolve City and State for a 6-digit Indian postal code."""
    cleaned = re.sub(r"\D", "", postal_code or "")
    if not _PIN_RE.match(cleaned):
        return {"postal_code": cleaned, "city": "", "state": "", "found": False}

    city, state = "", ""
    for provider in (_lookup_nominatim, _lookup_zippopotam):
        try:
            c, s = provider(cleaned)
            if c and not city:
                city = c
            if s and not state:
                state = s
            if city and state:
                break
        except (URLError, TimeoutError, ValueError, KeyError, OSError):
            continue

    return {
        "postal_code": cleaned,
        "city": city,
        "state": state,
        "found": bool(city or state),
    }
