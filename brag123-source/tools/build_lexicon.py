#!/usr/bin/env python3
"""Build the shipped lexicon. Public-domain sources only.

Urban Dictionary's compilation and definitions are not public domain and are
not downloaded. Contemporary headwords below are written for this game.
Older slang is extracted from Project Gutenberg texts that are public domain
in the USA.

  python tools/build_lexicon.py
"""
from __future__ import annotations

import json
import re
import sys
import urllib.request
import zipfile
from io import BytesIO
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "tools" / "lexicon_src"
OUT = ROOT / "live" / "assets" / "lexicon"
UA = {"User-Agent": "WordingWellLexicon/0.50 (offline game build; educational)"}

# Authored contemporary single-word slang. Not an Urban Dictionary export.
# No definitions. Headwords only, so a clear can land on the register a
# player actually tries. Hyphens and phrases are left out on purpose.
CONTEMPORARY = """
ace acid afk agg agro airball amped ampedup asf aura baddie bagged bail baller
bangin banger banked banned barebased bare baste based basic beat beefing beefy
bendy benjamins bent biff banger binge blazed bleh blicky bling blinged blooper
blowout bluff boomer boo boozy boujee bounce bougie brag brah brat bread bricked
bruh bussin busted buttcap buttercake butterface butterfingers buzzed buzzkill
caper capper capping cashapp catchy chad cheugy chillaxed chonky chopped clapback
clapped clout clowning clowned clutchy copium cracked crackhead cringe cringey
crunk crusty dabbed dabs dank darude deadass debo delulu degen derp derpy drip
drippy drunko dunked extra faked famed fanfic feral finna fire fireass fitcheck
flexed flexin flossy fomo fooled freaky freshie frfr fried frothed ftw ghosted
ghosting giga gigaChad glitched glowup goat goblin goated goon gooned gooning
grindset grody grounded grunge gucci gyatt hangry hella hype hyped ick icky
jank janky jeet juiced juicy kino kinged clappedout clapped litty lowkey highkey
maincharacter mid midwit mood moody munted noob noobed noobish normie og op
oof owned poggers pogged pressed pressedout rizz rizzed rizzler salty scuffed
sheesh shipost shook simp simping situationship sketchy skilled skillissue
skrrt slaps slapped slay slayed sleeper slump smirk snacc snatched sobered
softlaunch soup soyboy spaced spam spammed spooked stan stanned stoked stunting
sus sussy susness swag swagged tea thick thicky thirsty throwed tighty toxic
trolled trollface unalive unhinged valid vibe vibing vibey vamped viral woke
yapped yapping yeet yeeted yikes zaddy zesty zoned zonked
"""

SOURCES = [
    ("moby-zip", "https://archive.org/download/mobywordlists03201gut/mword10.zip"),
    ("grose-1811", "https://www.gutenberg.org/cache/epub/5402/pg5402.txt"),
    ("hotten-1859", "https://www.gutenberg.org/cache/epub/47018/pg47018.txt"),
    ("hotten-1874", "https://www.gutenberg.org/cache/epub/42108/pg42108.txt"),
    ("farmer-henley-v1", "https://www.gutenberg.org/cache/epub/78263/pg78263.txt"),
]


def fetch(url: str) -> bytes:
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=120) as r:
        return r.read()


def alpha_words(text: str) -> set[str]:
    return set(re.findall(r"[a-z]{2,24}", text.lower()))


def gut_body(text: str) -> str:
    a = text.find("*** START")
    b = text.find("*** END")
    if a != -1 and b > a:
        nl = text.find("\n", a)
        if nl != -1:
            return text[nl:b]
    return text


def headwords_from_dictionary(text: str) -> set[str]:
    """Entry lines only: a headword, then punctuation. Prose does not count."""
    out = set()
    for line in gut_body(text).splitlines():
        s = line.strip()
        m = re.match(r"^([A-Za-z][A-Za-z'’-]{1,23})\s*[,.;:]", s)
        if not m:
            continue
        raw = m.group(1).replace("’", "'")
        flat = re.sub(r"[^A-Za-z]", "", raw)
        if 2 <= len(flat) <= 24:
            out.add(flat.lower())
    return out


def moby_words(blob: bytes) -> set[str]:
    words = set()
    with zipfile.ZipFile(BytesIO(blob)) as zf:
        names = zf.namelist()
        (SRC / "moby-namelist.txt").write_text("\n".join(names), encoding="utf-8")
        for name in names:
            low = name.lower()
            if not low.endswith(".txt"):
                continue
            if not any(k in low for k in ("single", "common", "compound", "often")):
                continue
            raw = zf.read(name).decode("latin-1", "replace")
            (SRC / Path(name).name).write_bytes(zf.read(name))
            words |= alpha_words(raw)
    return words


def main() -> int:
    SRC.mkdir(parents=True, exist_ok=True)
    OUT.mkdir(parents=True, exist_ok=True)
    counts = {}
    general = set()
    slang = set()

    for key, url in SOURCES:
        dest = SRC / (key + (".zip" if url.endswith(".zip") else ".txt"))
        try:
            if dest.is_file() and dest.stat().st_size > 1000:
                blob = dest.read_bytes()
                print(f"cached {key} {len(blob)}")
            else:
                print(f"get {key}")
                blob = fetch(url)
                dest.write_bytes(blob)
                print(f"  {len(blob)} bytes")
        except Exception as e:
            print(f"FAIL {key} {e}")
            counts[key] = 0
            if key == "moby-zip":
                return 1
            continue
        if key == "moby-zip":
            got = moby_words(blob)
            general |= got
            counts[key] = len(got)
            if len(got) < 200000:
                print("moby extract is short; namelist follows")
                print((SRC / "moby-namelist.txt").read_text(encoding="utf-8")[:2000])
        else:
            text = blob.decode("utf-8", "replace")
            got = headwords_from_dictionary(text)
            slang |= got
            counts[key] = len(got)

    extra = ROOT / "tools" / "contemporary_slang.txt"
    if extra.is_file():
        CONTEMPORARY_TEXT = extra.read_text(encoding="utf-8")
    else:
        CONTEMPORARY_TEXT = CONTEMPORARY
    contemporary = alpha_words(CONTEMPORARY_TEXT) | alpha_words(CONTEMPORARY)
    # drop the camelcase leftovers that alpha_words split, and the notes
    contemporary -= {"not", "an", "urban", "dictionary", "export"}
    counts["contemporary-authored"] = len(contemporary)
    slang |= contemporary

    # Playable clears are 3..8 on this floor. The lexicon keeps 2..24 so the
    # size claim is the list, not the 8-wide window.
    deny = {"batty", "battyboy", "battyfold", "newfag", "oldfag", "samefag", "tripfag", "namefag"}
    lexicon = {w for w in (general | slang) if 2 <= len(w) <= 24 and w.isalpha() and w not in deny}
    playable = {w for w in lexicon if 3 <= len(w) <= 8}
    slang_in = slang & lexicon

    # Named .js so itch.io's HTML CDN gzips it. The body is still one word
    # per line and is fetched as text, not imported.
    words_path = OUT / "words.js"
    words_path.write_text("\n".join(sorted(lexicon)) + "\n", encoding="utf-8")
    legacy = OUT / "words.txt"
    if legacy.exists():
        legacy.unlink()
    meta = {
        "total": len(lexicon),
        "playable_3_to_8": len(playable),
        "slang_headwords_in_lexicon": len(slang_in),
        "general_alpha": len(general),
        "sources": counts,
        "urban_dictionary": "not included — compilation and definitions are copyrighted",
        "size_bar": "1966 Random House Unabridged is cited around 260,000 to 315,000 entries",
    }
    (OUT / "meta.json").write_text(json.dumps(meta, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(meta, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
