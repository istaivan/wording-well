# Lexicon

The playable list is `live/assets/lexicon/words.js`. It is still one headword per line. The `.js` name is there so itch.io's HTML CDN gzips it; the page fetches the file as text and does not run it. Counts below are from `meta.json` after `python tools/build_lexicon.py` on 2026-10-01.

| | |
|---|---|
| Total headwords, length 2–24 | 422,195 |
| Playable on the 8-wide floor, length 3–8 | 189,145 |
| Slang headwords that landed in the list | 10,512 |
| Moby alphabetic tokens | 419,655 |
| Contemporary headwords authored for this game | 2,912 |

The size bar is the 1966 Random House Unabridged, cited around 260,000 to 315,000 entries. This list is past that bar. The bar is the whole file. The page loads headwords of length 3 through 15. The 3–8 count above is the band that fit the earlier 8-wide floor.

## What is in the file

- Moby Word Lists, public domain by Grady Ward's dedication, Project Gutenberg #3201, taken here from the Internet Archive zip `mword10.zip`. Members used: `SINGLE.TXT`, `COMMON.TXT`, `COMPOUND.TXT`, `OFTENMIS.TXT`. Names, places, and acronym files in that zip were not members of the extract. Compounds and the often-misspelled list are included, so the count is not "single words only."
- Francis Grose, *1811 Dictionary of the Vulgar Tongue*, Project Gutenberg #5402. Public domain in the USA. Headwords only.
- John Camden Hotten, *A Dictionary of Slang, Cant, and Vulgar Words* (1859), Gutenberg #47018, and *The Slang Dictionary* (1874), Gutenberg #42108. Public domain in the USA. Headwords only.
- John S. Farmer and W. E. Henley, *Slang and its Analogues*, volume 1 (A–Byz, 1890), Gutenberg #78263. Public domain in the USA. Later volumes were not on Gutenberg on this date. Headwords only.
- `tools/contemporary_slang.txt`, a headword list written for this game. Words only. No definitions. It is not a copy of anyone's dictionary.

A spelling is valid when the headword is in the list. A short meaning for many of those headwords ships in `live/assets/lexicon/gloss.js`, one `word` and `meaning` separated by a tab, fetched as text and not run. The build on 2026-10-02 wrote 74,758 of those lines. The glass shows the meaning and does not name a book. A listed word with no meaning still clears, and the well says it is a word. A full line that spells nothing still clears, and the well says it cleared only on shape.

The meanings come from Webster's Unabridged Dictionary (1913), Project Gutenberg #29765, public domain: the first current sense, skipping a cross-reference and an obsolete sense. Where that book had none, a short sense from the slang books above is used. A few ordinary modern senses, written in `tools/build_gloss.py` and not copied from anywhere, fill headwords the older books missed. `tools/lexicon_src/webster-1913.txt` is the cached book.

## Gameplay short-word policy (v1.07)

The archived corpus is unchanged. Gameplay now filters three-letter entries through
`live/word-policy.js`, generated reproducibly by `tools/build_short_words.mjs` from
exact lowercase headwords in the cached Moby COMMON.TXT, with eleven abbreviation
exclusions and a small explicit modern-word supplement. Of 4,546 three-letter
entries in the corpus, 741 remain playable. CPU, FBI, USB, ABC, DNA, RNA, AFK, FTW
and LOL no longer trigger premature clears. CAT, KIT, NIT, ION and ATE still do.
This is deliberately conservative: some rare legitimate short words are excluded.
Words of four through fifteen letters retain the existing dictionary rule. A longer
word already on the board still clears even when a valid short word overlaps it;
this change does not hold legitimate short words for future drops.

## Everyday short words (v1.36)

The archived corpus is still unchanged, and the glass still counts it. What changed is
which three- and four-letter spellings clear by themselves. A long-session sample
(`tools/balance_sampler.mjs`, `docs/BALANCE_1_36.json`) found that 64.7% of the short
words 1.23 cleared were not everyday English (ANI, YOD, LAR, ROO, NAE, TTTN, ELNE…):
the corpus is large enough that random neighbours spell something in it.

`tools/build_short_words.mjs` now writes two sets into `live/word-policy.js`:
three-letter and four-letter words that are everyday English. Five letters and longer
still use the whole corpus, so a rare long word remains a find.

- **SCOWL**, size 35 and below (`english`, `american` and `british` word lists), Kevin
  Atkinson's Spell Checker Oriented Word Lists, release 2020.12.07, fetched once from
  SourceForge on 2026-10-05 and cached in `tools/lexicon_src/scowl/` with its
  `Copyright` file. Its notice: *Copyright 2000-2018 by Kevin Atkinson. Permission to
  use, copy, modify, distribute and sell these word lists, the associated scripts, the
  output created from the scripts, and its documentation for any purpose is hereby
  granted without fee, provided that the above copyright notice appears in all copies
  and that both that copyright notice and this permission notice appear in supporting
  documentation.* SCOWL's level 10 draws on Moby Words II, which is public domain.
  Nothing at runtime calls SourceForge; the shipped set is generated.
- The curated topic headwords (`live/topics.js`, `live/rounds.js`), so a range's own
  words always clear.
- A short hand list of modern words (YEET, SMOL, VIBE and the v1.07 supplement).
- `tools/lexicon_src/rare_short_words.txt`, authored for this game: three-letter words
  that are not everyday, slurs and vulgarities, read and listed by hand.

The result is 461 three-letter and 1,894 four-letter headwords that clear alone.

**Archaisms (v1.51).** Old words with literary currency clear alone too, even where everyday lists
omit them: FIE, ERE, YEA, OFT, YON, HIE, ELD, WOT, FRO, HATH, DOTH, DOST, YORE, SITH, WERT, WAST, LIEF,
FAIN, KITH, WEND, MOTE, TROW, ERST, LEAL, GYVE, HOLP, SMIT, MEED, LOTH, REDE (with THY, THEE, THOU, ANON
and others that already cleared). The list is authored in `tools/lexicon_src/archaic_short_words.txt`
and overrides the rare-word exclusions; acronyms and modern abbreviations are never added. Now 470
three-letter and 1,915 four-letter headwords clear alone.
A word that does not qualify still spells inside a longer word.

## Old English supplement (v1.52)

Words of five letters or more have always cleared from the whole archive list, which already holds most
archaisms (FORSOOTH, METHINKS, PRITHEE, GRAMERCY, YCLEPT, ZOUNDS, WASSAIL, WERGILD, WYRD, SCOP, THANE). Of
86 checked, it lacked six. `tools/lexicon_src/old_english.txt` is an authored supplement of Old English
and early-oath words it lacks (HWAET, MIDDANGEARD, DRYHTEN, EORL, WYRM, BEORN, WORDHORD, HWAELWEG,
EARENDEL and others; no proper names), spelled without diacritics. `tools/build_short_words.mjs` writes
it to `live/assets/lexicon/old-english.js`, which the page merges into its dictionary. The glass's count
of the archive list is unchanged.

## Common meanings and fair fill (2026-10-06)

An ordinary English three-letter meaning is sufficient even when the same spelling also has an obscure acronym meaning. RAM, BAT, CAN, CAT, MAP and other familiar words remain clear-worthy. Acronym-only entries still require a separately admitted ordinary sense; this is not a blanket admission of abbreviations.

Nineteen authored common-use corrections override the conservative rare-word exclusion: AWL, COB, COG, COO, COY, CUD, DON, DUB, DUN, EON, FOB, GOB, KEN, MAR, MAW, NIB, NIX, SEW, TIC. Their spellings already occur in the public-domain archive. `tools/lexicon_src/common_short_senses.json` records short meanings written for this game; both generators preserve the same rule. The short policy now admits 489 three-letter and 1,917 four-letter words (the reproducible generator's current four-letter count, with no new four-letter admissions in this pass). Production checks prove actual clears rather than membership alone.

The source-supported twelve-practice composite and its independent implementation are documented in [FAIR_FILL.md](FAIR_FILL.md). No Observer/Azed clues or grids, Chambers text, official Scrabble lists or modern editor compilations were copied. The archive itself is unchanged.

## Foundational twos and execution (v2.27)

Thirty-six authored ordinary spellings now clear at two letters, including pronouns, articles, prepositions, conjunctions, basic verbs and common utterances. `tools/lexicon_src/foundational_senses.json` records the complete admission set and authored meanings. Each spelling already exists in the public-domain archive; uncommon acronym-only pairs are not automatically admitted. Existing 489 three-letter and 1,917 four-letter admissions remain.

ROT was already admitted; the off-theme holding layer was the reproduced blocker. Common words now have a dependable collect path or an explicit optional growth wager, rather than an indefinite silent hold. Longer complete spellings retain priority. See [the diagnosis and practitioner-guided balance blend](BALANCE_2_27.md).

## Urban Dictionary policy

Urban Dictionary's compilation and its definitions are copyrighted. They were not downloaded, scraped, or reconstructed. The contemporary file is the closest lawful stand-in: headwords a player might try, written for this game, on top of the public-domain slang dictionaries. It is much smaller than Urban Dictionary, and it is not an Urban Dictionary export.

Nothing on the glass names Urban Dictionary, Grose, Hotten, or Farmer.
