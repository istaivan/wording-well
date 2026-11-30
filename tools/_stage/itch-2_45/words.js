// Floor scans. A sealed stone, a bone plug or a coffin pin breaks a run.
// "?" is a blank, up to two in a window.

const AZ = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
import { readings } from './multichance.js';

export function isFree(c) {
  return !!(c && c.letter && !c.plug && (c.rime | 0) <= 0 && (c.coffin | 0) <= 0);
}

export function cellChar(c) {
  if (!isFree(c)) return "";
  return c.letter;
}

function expand(raw, dict, tiles) {
  if(tiles.some(c=>c.alternates?.length)){
    if([...raw].filter(c=>c==='?').length>2)return null;
    const options=tiles.map(c=>c.letter==='?'?[...AZ]:readings(c));
    if(dict.matchChoices)return dict.matchChoices(options);
    const visit=(word,i)=>{if(i===options.length)return dict.has(word)?word:null;for(const ch of options[i]){const hit=visit(word+ch,i+1);if(hit)return hit;}return null;};
    return visit('',0);
  }
  const idxs = [];
  for (let i = 0; i < raw.length; i++) if (raw[i] === "?") idxs.push(i);
  if (idxs.length > 2) return null;
  if (idxs.length === 0) return dict.has(raw) ? raw : null;
  const limit = idxs.length === 1 ? 26 : 26 * 26;
  const chars = raw.split("");
  for (let k = 0; k < limit; k++) {
    let x = k;
    for (let j = 0; j < idxs.length; j++) {
      chars[idxs[j]] = AZ[x % 26];
      x = Math.floor(x / 26);
    }
    const w = chars.join("");
    if (dict.has(w)) return w;
  }
  return null;
}

// A spelling names the word. A full line with no spelling is shape only.
// lookup(word) returns a short meaning, or "" when we have none.
export function clearNotice(words, fullLines, lookup) {
  if (!words.length && fullLines > 0) return "Cleared only on shape";
  if (!words.length) return "";
  const lines = [];
  const seen = new Set();
  for (const hit of words) {
    if (seen.has(hit.word)) continue;
    seen.add(hit.word);
    const meaning = lookup ? String(lookup(hit.word) || "").trim() : "";
    lines.push(meaning ? hit.word + " — " + meaning : hit.word + " — a word");
    if (lines.length === 3) break;
  }
  let msg = lines.join(" · ");
  // A full line that is not itself the spelling also left. Say so.
  if (fullLines > 0 && words.every((hit) => !hit.elevated)) msg += " · Cleared only on shape";
  return msg;
}

// only: optional {rows, cols} Sets. A caller that needs hits through particular squares
// scans just their lines (the bot's planner); the page always scans everything.
export function findWords(floor, dict, minLen = 2, only = null) {
  const hits = [];
  const height = floor.length;
  const width = floor[0] ? floor[0].length : 0;
  const scan = (chars, coords) => {
    let start = 0;
    while (start < chars.length) {
      if (!chars[start]) { start++; continue; }
      let end = start;
      while (end < chars.length && chars[end]) end++;
      const run = chars.slice(start, end).join("");
      for (let i = 0; i < run.length; i++) {
        for (let j = i + minLen; j <= run.length; j++) {
          const raw = run.slice(i, j);
          const cells=coords.slice(start+i,start+j),tiles=cells.map(c=>floor[c.z][c.x]);
          const word = expand(raw, dict, tiles);
          if (word) {
            const reveals=[];tiles.forEach((c,k)=>{if(c.letter!=='?'&&c.letter!==word[k]&&(c.alternates||[]).includes(word[k]))reveals.push({...cells[k],letter:word[k],face:c.letter});});
            const scoredRaw=[...word].map((ch,k)=>raw[k]==='?'?'?':ch).join('');
            hits.push({ word, raw:scoredRaw, cells, ...(reveals.length?{reveals}: {}) });
          }
        }
      }
      start = end;
    }
  };
  for (let z = 0; z < height; z++) {
    if (only && !only.rows.has(z)) continue;
    scan(floor[z].map(cellChar), floor[z].map((_, x) => ({ x, z })));
  }
  for (let x = 0; x < width; x++) {
    if (only && !only.cols.has(x)) continue;
    scan(floor.map((row) => cellChar(row[x])), floor.map((_, z) => ({ x, z })));
  }
  return hits;
}
