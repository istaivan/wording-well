"""Two game-discovered fixes; source anchors fail closed."""
from pathlib import Path
pi=Path('D:/DPS Polyglot UE5 Tool');pa=Path('D:/DPS Polyasset UE5 Tool')
def change(p,a,b):
 s=p.read_text(encoding='utf-8');assert s.count(a)==1,(p,a[:80]);p.write_text(s.replace(a,b),encoding='utf-8')
change(pi/'polyitch/src/brag.rs','    let mut doc = false;\n    for raw in text.lines().take(80) {','    let mut doc = false;\n    let mut block = false;\n    for raw in text.lines().take(80) {')
change(pi/'polyitch/src/brag.rs','        let was_doc = doc;\n','        let was_doc = doc;\n        let was_block = block;\n        if trimmed.starts_with("/*") { block = true; }\n')
change(pi/'polyitch/src/brag.rs','        if (is_comment(raw) || opener || was_doc || doc) && raw.to_uppercase().contains(marker) { return true; }','        if (is_comment(raw) || opener || was_doc || doc || block || was_block) && raw.to_uppercase().contains(marker) { return true; }\n        if block && raw.contains("*/") { block = false; }')
with (pi/'polyitch/src/brag.rs').open('a',encoding='utf-8')as f:f.write('''
#[cfg(test)] mod block_scope_regression {
 use super::*;
 #[test] fn unstarred_block_header_is_metadata_but_following_strings_are_not() {
  assert_eq!(scope_of(Path::new("tools/job.rs"),"/*\\nPOLYITCH-BRAG: remix\\n*/\\nfn job() {}"),Scope::Remix);
  assert_eq!(scope_of(Path::new("src/job.rs"),"/* header */\\nconst S: &str = \\\"POLYITCH-BRAG: TOOLING\\\";"),Scope::Remix);
  assert_eq!(scope_of(Path::new("tools/job.rs"),"/*\\nordinary header\\n*/\\nconst S: &str = \\\"POLYITCH-BRAG: REMIX\\\";"),Scope::Tooling);
 }
}
''')
change(pi/'polyitch/Cargo.toml','version = "0.1.24"','version = "0.1.25"')
change(pa/'polyasset/formats/tld.py','    w, h = img.width, img.height\n','''    w, h = img.width, img.height
    if type(tile) is not int or not 1 <= tile <= 255 or type(w) is not int or type(h) is not int or w <= 0 or h <= 0 or len(img.rgba) != w*h*4:
        raise ValueError("invalid TLD producer dimensions")
    if ((w+tile-1)//tile)*tile*((h+tile-1)//tile)*tile*4 > 16777216 or (w+tile-1)//tile > 65535 or (h+tile-1)//tile > 65535:
        raise ValueError("TLD output limit exceeded")
''')
change(pa/'polyasset/formats/tld.py','    out = bytearray()\n    out += MAGIC','    if len(tiles) > 65536:\n        raise ValueError("TLD tile index limit exceeded")\n    out = bytearray()\n    out += MAGIC')
p=pa/'polyasset/formats/tld.py';s=p.read_text(encoding='utf-8');start=s.index('def decode(blob: bytes) -> Image:');end=s.index('\n\ndef stats(',start)
s=s[:start]+'''def decode(blob: bytes) -> Image:
    if len(blob) < 16 or blob[:4] != MAGIC:
        raise ValueError("not a TLD file")
    ver, tile_w, tile_h, bpp, tw, th, nunique = struct.unpack(">BBBBHHI", blob[4:16])
    if ver != VERSION or bpp != 4 or not all((tile_w,tile_h,tw,th,nunique)) or nunique > 65536:
        raise ValueError("invalid TLD header")
    w,h=tw*tile_w,th*tile_h
    tbytes=tile_w*tile_h*4
    map_start=16+nunique*tbytes
    if w*h*4 > 16777216 or len(blob) != map_start+tw*th*2:
        raise ValueError("invalid TLD length or output limit")
    mapping=struct.unpack('>'+str(tw*th)+'H',blob[map_start:])
    if any(index >= nunique for index in mapping):
        raise ValueError("invalid TLD tile index")
    rgba=bytearray(w*h*4)
    for ty in range(th):
        for tx in range(tw):
            at=16+mapping[ty*tw+tx]*tbytes
            for row in range(tile_h):
                src=at+row*tile_w*4
                dst=((ty*tile_h+row)*w+tx*tile_w)*4
                rgba[dst:dst+tile_w*4]=blob[src:src+tile_w*4]
    return Image(w,h,bytes(rgba))
'''+s[end:];p.write_text(s,encoding='utf-8')
(pa/'polyasset/js/tld.js').write_bytes(Path('tools/tld_decoder_2_20.js').read_bytes())
Path('live/polyasset/tld.js').write_bytes((pa/'polyasset/js/tld.js').read_bytes())
change(pa/'polyasset/__init__.py','__version__ = "1.26.8"','__version__ = "1.26.9"')
(pa/'polyasset/tests/test_tld_browser.py').write_text('''import unittest,subprocess,struct
from pathlib import Path
from polyasset.formats import tld
from polyasset.formats.pixels import Image
class TldBrowser(unittest.TestCase):
 def test_python_validation(self):
  img=Image(2,2,bytes([1,2,3,255])*4);valid=tld.encode(img,2)
  self.assertEqual(tld.decode(valid).rgba,img.rgba)
  bad=[valid[:15],valid[:-1],valid+b'x',valid[:4]+b'\\x02'+valid[5:],valid[:5]+b'\\x00'+valid[6:],valid[:7]+b'\\x03'+valid[8:],valid[:-2]+b'\\x00\\x01']
  for blob in bad:
   with self.assertRaises(ValueError):tld.decode(blob)
  for tile in [0,-1,256,1.5,True]:
   with self.assertRaises(ValueError):tld.encode(img,tile)
  with self.assertRaises(ValueError):tld.encode(Image(2,2,b'x'),2)
 def test_browser_validation(self):
  r=subprocess.run(['node',str(Path(__file__).with_name('tld_check.mjs'))],capture_output=True,text=True)
  self.assertEqual(r.returncode,0,r.stdout+r.stderr)
''',encoding='utf-8')
(pa/'polyasset/tests/tld_check.mjs').write_text('''import '../js/tld.js';
const bytes=new Uint8Array(34),v=new DataView(bytes.buffer);bytes.set([84,76,68,49,1,2,2,4]);v.setUint16(8,1);v.setUint16(10,1);v.setUint32(12,1);for(let i=16;i<32;i++)bytes[i]=i%4===3?255:10;
const good=decodeTLD(bytes);if(good.width!==2||good.rgba.length!==16)throw Error('round trip');
const offset=new Uint8Array(40);offset.set(bytes,3);if(decodeTLD(new DataView(offset.buffer,3,34)).rgba[0]!==10)throw Error('typed view offset');
const bad=[bytes.slice(0,15),bytes.slice(0,-1),new Uint8Array([...bytes,0])];
for(const [at,value]of [[4,2],[5,0],[7,3],[33,1],[12,128]]){const b=bytes.slice();b[at]=value;bad.push(b);}
for(const b of bad){let refused=false;try{decodeTLD(b);}catch{refused=true;}if(!refused)throw Error('bad TLD accepted');}console.log('TLD-CHECK-OK',bad.length);
''',encoding='utf-8')
print('TOOLS-2_20-PATCHED')
