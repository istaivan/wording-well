"""Date both fixes, preserve checked snapshots, and keep the local playbooks in sync."""
from pathlib import Path
import subprocess,sys
pi=Path('D:/DPS Polyglot UE5 Tool');pa=Path('D:/DPS Polyasset UE5 Tool')
def under(p,note):
 s=p.read_text(encoding='utf-8');first,rest=s.split('\n',1);assert note not in s;p.write_text(first+'\n\n'+note+'\n'+rest,encoding='utf-8')
pinote='''## 2026-10-06 — Wording Well 2.20 / polyitch 0.1.25

Unstarred lines inside genuine block-comment headers were invisible to scope metadata, while code strings trailing a closing comment could incorrectly opt into remix scope. The parser now tracks block context and limits metadata to the comment segment. Regressions cover a genuine multiline opt-in, strings after closed comments and a same-line trailing string. All 64 unit, three compiler and one pipeline tests pass. The game adds five float/widening-aware Rust jobs for existing alternate bonuses, hidden-count thresholds, drought gaps, reveal lifetime and ding semitones; sixteen exports occupy 1083 bytes after 1719 exact parity cases. Four paired 120-drop production records remain identical. Sources and the original JS paths remain; no new language count is claimed.
'''
panote='''## 2026-10-06 — Wording Well 2.20 / polyasset 1.26.9

TLD decoding previously trusted dimensions/body sizes and ignored version/channel metadata, allowing malformed or oversized allocations and invalid tile indices. Python and browser decoders now validate exact lengths, positive dimensions, version/channels, uint16 indices and a 16 MiB output ceiling before allocation; the producer enforces matching limits and complete RGBA input. Typed-array views retain their offsets. All fifteen shared tests pass. An actual SLD bank serves two existing game atlases at 1107 bytes versus 2258 PNG bytes, with exact pixel parity. The flame TLD is 1424 versus PNG 389; study GLD is lossless at 10653 versus WAV 10628, explicitly larger brag choices. Ordered runtime cascades retain QOI/DOA then PNG/WAV; both consumers share one SLD load. Real muted probes separately exercise normal, all-missing, corrupt-primary and all-codec-failure routes.
'''
for p in [pi/'polyitch/CHANGELOG.md',pi/'POLYGLOT_ITCH_PLAYBOOK.md',Path('_playbooks/POLYGLOT_ITCH_PLAYBOOK.md')]:under(p,pinote)
for p in [pa/'ROADMAP.md',pa/'POLYASSET_PLAYBOOK.md',Path('_playbooks/POLYASSET_PLAYBOOK.md')]:under(p,panote)
for tool in [pi,pa]:subprocess.run([sys.executable,'-X','utf8',str(tool/'tools/snapshot.py'),'wording-well-2_20-brag'],check=True,timeout=75)
print('SWEEP-NOTES-SNAPSHOTS-OK')
