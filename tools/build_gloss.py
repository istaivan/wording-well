#!/usr/bin/env python3
"""Short meanings for headwords already in the playable list.

The glass shows the meaning and does not name a book. Sources stay here:
Webster's Unabridged Dictionary (1913), public domain, Project Gutenberg
#29765, plus the slang books already kept under tools/lexicon_src.
A headword with no short sense ships as a word and the well says "a word".

  python tools/build_gloss.py
"""
from __future__ import annotations

import re
import json
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "tools" / "lexicon_src"
OUT = ROOT / "live" / "assets" / "lexicon" / "gloss.js"
WORDS = ROOT / "live" / "assets" / "lexicon" / "words.js"
WEBSTER_URL = "https://www.gutenberg.org/cache/epub/29765/pg29765.txt"
UA = {"User-Agent": "WordingWellGloss/0.63 (offline game build)"}

# Meanings for headwords this game authored. Ordinary senses only.
CONTEMPORARY = {
    "afk": "away from the keys",
    "aggro": "ready for a fight",
    "aura": "the air a person gives off",
    "baddie": "an attractive person, or a villain",
    "based": "unbothered and sure of oneself",
    "basic": "plain and predictable",
    "beef": "a quarrel",
    "bling": "flashy jewelry",
    "boomer": "a person of the baby-boom generation",
    "bougie": "showily refined",
    "bruh": "a familiar address to a man",
    "bussin": "delicious",
    "cap": "a lie",
    "capping": "lying",
    "chad": "a conventionally handsome man",
    "chill": "calm",
    "clout": "influence",
    "clutch": "coming through at the last moment",
    "cringe": "secondhand embarrassment",
    "dank": "excellent, of a meme or of cannabis",
    "deadass": "completely serious",
    "delulu": "willfully unrealistic",
    "drip": "a stylish outfit",
    "extra": "over the top",
    "fam": "one's close people",
    "finna": "about to",
    "fire": "excellent",
    "flex": "a show of wealth or skill",
    "fomo": "fear of missing out",
    "ghosted": "cut off without a word",
    "goat": "the greatest of all time",
    "goated": "the greatest of all time",
    "grind": "steady hard work",
    "hangry": "angry from hunger",
    "hella": "very",
    "highkey": "openly",
    "hype": "excited praise",
    "janky": "shoddy",
    "lit": "excellent and lively",
    "lowkey": "quietly",
    "mid": "mediocre",
    "noob": "a beginner",
    "normie": "a conventional person",
    "oof": "a grunt of pain or dismay",
    "pog": "an outburst of excitement",
    "rizz": "charm, especially romantic charm",
    "salty": "sore about a loss",
    "sheesh": "an exclamation of surprise",
    "simp": "someone overly devoted to a crush",
    "slay": "to succeed with style",
    "snatched": "looking excellent",
    "stan": "an intense fan",
    "sus": "suspect",
    "sussy": "suspect",
    "swag": "bold style",
    "tea": "gossip",
    "vibes": "the mood of a moment",
    "vibe": "a mood",
    "yeet": "to throw hard",
    "yeeted": "threw hard",
    "zesty": "lively",
}


def wanted() -> set[str]:
    keys = set()
    for line in WORDS.read_text(encoding="utf-8").splitlines():
        w = line.strip().lower()
        if 3 <= len(w) <= 15 and w.isalpha():
            keys.add(w)
    return keys


# A period inside an abbreviation is not the end of the sense.
_ABBREV = re.compile(
    r"\b(?:esp|etc|Mr|Mrs|Dr|St|Jr|Sr|viz|cf|No|Fig|Vol|ed|ca|al)\.|\bi\.e\.|\be\.g\.",
    re.IGNORECASE,
)


def shorten(text: str) -> str:
    text = re.sub(r"\[[^\]]*\]", " ", text)
    text = re.sub(r"\([^)]*\)", " ", text)
    text = re.sub(r"\{[^}]*\}", " ", text)
    text = re.sub(r"\s+", " ", text).strip(" ,;:-")
    text = _ABBREV.sub(lambda m: m.group(0).replace(".", "\u0000"), text)
    text = re.split(r"[.;]", text, maxsplit=1)[0].strip(" ,;:-")
    text = text.replace("\u0000", ".")
    text = re.sub(r"\s+,", ",", text)
    text = re.sub(r"\s+", " ", text).strip(" ,;:-")
    text = re.sub(r",?\s+esp\.?$", "", text).strip(" ,;:-")
    if len(text) > 72:
        text = text[:72].rsplit(" ", 1)[0].rstrip(" ,;:-")
        text = re.sub(r",?\s+esp\.?$", "", text).strip(" ,;:-")
    if len(text) < 4 or not re.search(r"[a-zA-Z]{3}", text):
        return ""
    if re.match(r"(?i)^see\s+", text):
        return ""
    return text[0].lower() + text[1:]


def ensure_webster() -> Path:
    dest = SRC / "webster-1913.txt"
    if dest.exists() and dest.stat().st_size > 1_000_000:
        print("webster cached", dest.stat().st_size)
        return dest
    SRC.mkdir(parents=True, exist_ok=True)
    print("fetching webster 1913")
    req = urllib.request.Request(WEBSTER_URL, headers=UA)
    with urllib.request.urlopen(req, timeout=180) as r:
        data = r.read()
    dest.write_bytes(data)
    print("webster bytes", len(data))
    return dest


def _sense_chunks(body: str) -> list[str]:
    """Senses in reading order. A numbered line that already holds the
    sentence is one. A Defn: paragraph is one. A bare label waits."""
    lines = body.splitlines()
    chunks: list[str] = []
    i = 0
    while i < len(lines):
        stripped = lines[i].strip()
        numbered = re.match(r"^\d+\.\s+(?:\([^)]*\)\s*)?(.*)$", stripped)
        if numbered or stripped.startswith("Defn:"):
            if numbered:
                parts = [numbered.group(1).strip()] if numbered.group(1).strip() else []
            else:
                parts = [stripped[5:].strip()]
            j = i + 1
            while j < len(lines):
                nxt = lines[j].strip()
                if (
                    not nxt
                    or nxt.startswith("Note:")
                    or nxt.startswith("Defn:")
                    or nxt.startswith("--")
                    or re.match(r"^\d+\.", nxt)
                    or re.match(r"^\([a-z]\)", nxt)
                ):
                    break
                parts.append(nxt)
                j += 1
            text = " ".join(p for p in parts if p).strip()
            if text and not text.endswith("-"):
                chunks.append(text)
            i = j
            continue
        i += 1
    return chunks


def _usable(chunk: str) -> str:
    if re.search(r"\[Obs(?:olete)?\.?\]", chunk, re.IGNORECASE):
        return ""
    bare = re.sub(r"\[[^\]]*\]", " ", chunk)
    bare = re.sub(r"\s+", " ", bare).strip()
    if re.match(r"(?i)^see\s+\S", bare):
        return ""
    return shorten(chunk)


def first_sense(body: str) -> str:
    for chunk in _sense_chunks(body):
        gloss = _usable(chunk)
        if gloss:
            return gloss
    return ""


def webster_glosses(path: Path, keys: set[str]) -> dict[str, str]:
    text = path.read_text(encoding="utf-8", errors="replace")
    start = text.find("*** START")
    end = text.find("*** END")
    if start != -1 and end > start:
        nl = text.find("\n", start)
        text = text[nl:end]
    out: dict[str, str] = {}
    head = re.compile(r"(?m)^([A-Z][A-Z'\-]{2,22})\s*$")
    marks = list(head.finditer(text))
    for i, m in enumerate(marks):
        word = re.sub(r"[^a-z]", "", m.group(1).lower())
        if word not in keys or word in out:
            continue
        stop = marks[i + 1].start() if i + 1 < len(marks) else m.end() + 1600
        body = text[m.end():min(stop, m.end() + 1600)]
        gloss = first_sense(body)
        if gloss:
            out[word] = gloss
    return out


def slang_glosses(path: Path, keys: set[str], have: set[str]) -> dict[str, str]:
    if not path.exists():
        return {}
    text = path.read_text(encoding="utf-8", errors="replace")
    out: dict[str, str] = {}
    lines = text.splitlines()
    i = 0
    pat = re.compile(r"^([A-Z][A-Z'’\-]{2,22})(?:[, ].*)?\.\s+(\S.*)$")
    while i < len(lines):
        m = pat.match(lines[i])
        if not m:
            i += 1
            continue
        word = re.sub(r"[^a-z]", "", m.group(1).lower())
        defin = m.group(2)
        j = i + 1
        while j < len(lines) and (lines[j].startswith("  ") or lines[j].startswith("\t")):
            defin += " " + lines[j].strip()
            j += 1
        if word in keys and word not in have and word not in out:
            gloss = shorten(defin)
            if gloss:
                out[word] = gloss
        i = j
    return out


def main() -> None:
    keys = wanted()
    print("headwords", len(keys))
    web = webster_glosses(ensure_webster(), keys)
    print("webster", len(web))
    gloss = dict(web)
    for name in ("grose-1811.txt", "hotten-1859.txt", "hotten-1874.txt", "farmer-henley-v1.txt"):
        extra = slang_glosses(SRC / name, keys, set(gloss))
        print(name, len(extra))
        gloss.update(extra)
    added = 0
    for word, meaning in CONTEMPORARY.items():
        if word in keys and word not in gloss:
            gloss[word] = meaning
            added += 1
    print("contemporary", added)
    common = json.loads((SRC / 'common_short_senses.json').read_text(encoding='utf-8'))
    common.update(json.loads((SRC / 'foundational_senses.json').read_text(encoding='utf-8')))
    for word, meaning in common.items():
        if word.lower() in keys:
            gloss[word.lower()] = meaning
    lines = [w + "\t" + gloss[w] for w in sorted(gloss)]
    OUT.write_text("\n".join(lines) + "\n", encoding="utf-8", newline="\n")
    print("gloss", len(lines), "bytes", OUT.stat().st_size)
    spots = {
        "cat": "animal",
        "dog": "domestic dog",
        "stone": "mineral",
        "the": "nouns",
    }
    for word, needle in spots.items():
        got = gloss.get(word, "")
        print("spot", word, got or "(none)")
        if needle not in got:
            raise SystemExit(f"gloss spot failed for {word}: {got}")
        if word == "stone" and "kidney" in got:
            raise SystemExit(f"gloss spot failed for stone: {got}")
        if word == "the" and "thee" in got.lower():
            raise SystemExit(f"gloss spot failed for the: {got}")
    print("GLOSS-OK")


if __name__ == "__main__":
    main()
