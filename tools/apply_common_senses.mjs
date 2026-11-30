// Authored ordinary meanings; no outside definitions or collections copied.
import fs from 'node:fs';
const source={...JSON.parse(fs.readFileSync(new URL('./lexicon_src/common_short_senses.json',import.meta.url),'utf8')),...JSON.parse(fs.readFileSync(new URL('./lexicon_src/foundational_senses.json',import.meta.url),'utf8'))};
const file=new URL('../live/assets/lexicon/gloss.js',import.meta.url),lines=fs.readFileSync(file,'utf8').split(/\r?\n/),found=new Set();
const out=lines.map(line=>{const tab=line.indexOf('\t');if(tab<1)return line;const key=line.slice(0,tab).toUpperCase();if(!(key in source))return line;found.add(key);return line.slice(0,tab)+'\t'+source[key];});
for(const [word,meaning]of Object.entries(source))if(!found.has(word))out.push(word.toLowerCase()+'\t'+meaning);
fs.writeFileSync(file,out.filter(Boolean).join('\n')+'\n');console.log('COMMON-SENSES-OK',Object.keys(source).length);
