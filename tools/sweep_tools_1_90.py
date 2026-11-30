"""Shared brag/parser and GLD validation fixes discovered during this enrichment."""
from pathlib import Path
import shutil
pi=Path('D:/DPS Polyglot UE5 Tool');pa=Path('D:/DPS Polyasset UE5 Tool')
def change(p,a,b):
    s=p.read_text(encoding='utf-8');assert s.count(a)==1,(p,a[:70]);p.write_text(s.replace(a,b),encoding='utf-8')
p=pi/'polyitch/src/brag.rs'
change(p,'        let line = raw.trim_start_matches', '''        // A help string naming the banner is code, not a citation opener.
        if !is_comment(raw) && !in_docstring && !opened_here {
            in_banner = false;
            continue;
        }
        let line = raw.trim_start_matches''')
with p.open('a',encoding='utf-8') as f:f.write('''
#[cfg(test)]
mod citation_string_regression {
 use super::*;
 #[test] fn help_string_cannot_open_a_citation_banner() {
  let source="const HELP: &str = \\\"TECHNIQUE CITATIONS\\\";\\n// TYPESTATE not a declared banner\\n// ZERO_COPY not a declared banner\\nfn run() {}\\n";
  assert!(citations_in(source).is_empty());
  assert_eq!(citations_in("// TECHNIQUE CITATIONS\\n// TYPESTATE the real header\\nfn run() {}"),vec!["TYPESTATE the real header"]);
 }
}
''')
change(pi/'polyitch/Cargo.toml','version = "0.1.22"','version = "0.1.23"')
gld_js='''/* GLD decoder — Grain Ledger. Twin of polyasset/formats/gld.py */
(function(root){
  function decodeGLD(buf){
    const b=buf instanceof Uint8Array?buf:new Uint8Array(buf);
    if(b.length<21||b[0]!==71||b[1]!==76||b[2]!==68||b[3]!==49||b[4]!==1)throw Error('invalid GLD1 header');
    const v=new DataView(b.buffer,b.byteOffset,b.byteLength);
    const rate=v.getUint32(5),ch=v.getUint16(9),grain=v.getUint16(11),nunique=v.getUint32(13),nseq=v.getUint32(17);
    const gbytes=grain*ch*2,samples=nseq*grain*ch,expected=21+nunique*gbytes+nseq*4;
    if(!rate||!ch||!grain||nunique>nseq||(nseq&&!nunique)||!Number.isSafeInteger(expected)||expected!==b.length||samples>16777216)throw Error('invalid GLD dimensions or length');
    const pcm=new Int16Array(samples),seqAt=21+nunique*gbytes;
    for(let s=0;s<nseq;s++){
      const idx=v.getUint32(seqAt+s*4);if(idx>=nunique)throw Error('invalid GLD grain index');
      for(let k=0;k<grain*ch;k++)pcm[s*grain*ch+k]=v.getInt16(21+idx*gbytes+k*2,true);
    }
    return {rate,channels:ch,pcm,unique:nunique,grain};
  }
  root.decodeGLD=decodeGLD;
})(typeof window!=='undefined'?window:globalThis);
'''
(pa/'polyasset/js/gld.js').write_text(gld_js,encoding='utf-8')
p=pa/'polyasset/formats/gld.py'
change(p,'    if blob[:4] != MAGIC:\n','    if len(blob) < 21 or blob[:4] != MAGIC:\n')
change(p,'    gbytes = grain * ch * 2\n    i = 21','''    gbytes = grain * ch * 2
    expected = 21 + nunique * gbytes + nseq * 4
    if not rate or not ch or not grain or nunique > nseq or (nseq and not nunique) or len(blob) != expected or nseq * grain * ch > 16777216:
        raise ValueError("invalid GLD dimensions or length")
    i = 21''')
change(p,'        chunk = struct.unpack("<" + "h" * (gbytes // 2), grains[idx])','''        if idx >= nunique:
            raise ValueError("invalid GLD grain index")
        chunk = struct.unpack("<" + "h" * (gbytes // 2), grains[idx])''')
change(pa/'polyasset/__init__.py','__version__ = "1.26.6"','__version__ = "1.26.7"')
shutil.copyfile(pa/'polyasset/js/gld.js','live/polyasset/gld.js')
(pa/'polyasset/tests/gld_check.mjs').write_text(Path('tools/gld_check.mjs').read_text().replace("../live/polyasset/gld.js","../js/gld.js"),encoding='utf-8')
(pa/'polyasset/tests/test_gld_browser.py').write_text('''import unittest,subprocess,struct
from pathlib import Path
from polyasset.formats import gld
class GldBrowser(unittest.TestCase):
 def test_browser_validation(self):
  r=subprocess.run(['node',str(Path(__file__).with_name('gld_check.mjs'))],capture_output=True,text=True)
  self.assertEqual(r.returncode,0,r.stdout+r.stderr)
 def test_python_validation(self):
  valid=b'GLD1'+struct.pack('>BIHHII',1,22050,1,2,1,2)+struct.pack('<hh',123,-456)+struct.pack('>II',0,0)
  self.assertEqual(gld.decode(valid).pcm,struct.pack('<hhhh',123,-456,123,-456))
  bad=[valid[:20],valid[:-1],valid+b'x',valid[:4]+b'\\x02'+valid[5:],valid[:-4]+struct.pack('>I',1)]
  for blob in bad:
   with self.assertRaises(ValueError):gld.decode(blob)
''',encoding='utf-8')
print('SWEEP-TOOLS-1_90-PATCHED')
