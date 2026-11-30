"""Record the tested visual pass's shared-tool changes without replacing history."""
from pathlib import Path
pi=Path('D:/DPS Polyglot UE5 Tool');pa=Path('D:/DPS Polyasset UE5 Tool')
def under_title(p,note):
    s=p.read_text(encoding='utf-8');first,rest=s.split('\n',1);assert note not in s,p
    p.write_text(first+'\n\n'+note+'\n'+rest,encoding='utf-8')
pi_note='''## 2026-10-06 — Wording Well 2.00 / polyitch 0.1.24

Scope markers in ordinary code strings could falsely opt tools into remix code or remove game code from the verdict. Only actual header comments/docstrings now declare scope; genuine explicit remix markers still override a tools path. The regression covers both false directions plus a genuine comment and Python docstring. All 63 unit, three language-build and one pipeline tests pass. The game's eleven Rust exports include visible animation-frame selection and are adopted only after full JS parity. Canonical brag censuses keep retained source copies without counting them as new authorship.
'''
pa_note='''## 2026-10-06 — Wording Well 2.00 / polyasset 1.26.8

GLD encoding could accept zero, fractional or oversized grains until division/struct packing failed, and could create outputs exceeding the decoder's sample limit. The producer now validates header ranges and padded output size before encoding. Thirteen shared tests pass, including valid round trips and invalid producer sizes. New combat/flame atlases retain pixel-identical PNG twins; three new DOA voices retain WAV twins and independent quality receipts. QOI is 838/890 bytes for badges and 1341/1368 for flashes; the flame QOI is 400/389, an explicitly larger brag file. Missing and corrupted optional assets retain real renderer/playback fallbacks.
'''
for p in [pi/'polyitch/CHANGELOG.md',pi/'POLYGLOT_ITCH_PLAYBOOK.md',Path('_playbooks/POLYGLOT_ITCH_PLAYBOOK.md')]:under_title(p,pi_note)
for p in [pa/'ROADMAP.md',pa/'POLYASSET_PLAYBOOK.md',Path('_playbooks/POLYASSET_PLAYBOOK.md')]:under_title(p,pa_note)
print('SWEEP-NOTES-2_00-OK')
