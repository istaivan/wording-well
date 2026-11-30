"""Ledger and freeze the tested shared-tool increments without replacing history."""
from pathlib import Path
pi=Path('D:/DPS Polyglot UE5 Tool');pa=Path('D:/DPS Polyasset UE5 Tool')
def under_title(p,note):
    s=p.read_text(encoding='utf-8');first,rest=s.split('\n',1)
    assert note not in s,p
    p.write_text(first+'\n\n'+note+'\n'+rest,encoding='utf-8')
pi_note='''## 2026-10-06 — Wording Well 1.90 / polyitch 0.1.23

An ordinary code string containing `TECHNIQUE CITATIONS` could open a citation banner and credit following comment lines as techniques. The parser now requires comment/docstring context before opening it. The real header regression remains accepted; the help-string regression is refused. All 62 unit, three language-build and one pipeline tests pass. Generic Rust compilation adopts eight actual combat exports only after 840 parity cases. Retained sweep copies are not new authored code: Wording Well's canonical census reports them separately from the whole-tree baseline. No line padding or new language-count claim.
'''
pa_note='''## 2026-10-06 — Wording Well 1.90 / polyasset 1.26.7

GLD's browser decoder previously ignored the version byte, used signed counts, and could silently fill truncated grains with zero samples or allocate an enormous declared output. JS and Python now validate the exact body length, nonzero rate/channel/grain dimensions, version and sequence indices before decoding, with a 16,777,216-sample ceiling. Typed-array views retain their offsets. Twelve shared tests pass; actual corrupt GLD playback reaches WAV without disturbing DOA voices. The repeated-grain ember cue is PCM-identical to its WAV twin: 933 versus 7,084 bytes (denominator WAV). Brag mode is explicit; bigger DOI/TLD badge candidates remain scratch, with QOI 703 versus PNG 786 adopted. Decoder copies match byte for byte.
'''
under_title(pi/'polyitch/CHANGELOG.md',pi_note)
under_title(pa/'ROADMAP.md',pa_note)
for p in [pi/'POLYGLOT_ITCH_PLAYBOOK.md',Path('_playbooks/POLYGLOT_ITCH_PLAYBOOK.md')]:under_title(p,pi_note)
for p in [pa/'POLYASSET_PLAYBOOK.md',Path('_playbooks/POLYASSET_PLAYBOOK.md')]:under_title(p,pa_note)
print('SWEEP-NOTES-1_90-OK')
