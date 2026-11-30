from pathlib import Path
p=Path('D:/DPS Polyglot UE5 Tool/polyitch/src/brag.rs');s=p.read_text(encoding='utf-8')
a='        if (is_comment(raw) || opener || was_doc || doc || block || was_block) && raw.to_uppercase().contains(marker) { return true; }'
b='''        // A closing block delimiter cannot donate trailing code strings to metadata.
        let block_text = if block || was_block { raw.split("*/").next().unwrap_or("") } else { "" };
        if block_text.to_uppercase().contains(marker) { return true; }
        if ((!block && !was_block && is_comment(raw)) || opener || was_doc || doc) && raw.to_uppercase().contains(marker) { return true; }'''
assert s.count(a)==1;s=s.replace(a,b)
a='  assert_eq!(scope_of(Path::new("tools/job.rs"),"/*\\nordinary header\\n*/\\nconst S: &str = \\\"POLYITCH-BRAG: REMIX\\\";"),Scope::Tooling);'
b=a+'\n  assert_eq!(scope_of(Path::new("tools/job.rs"),"/* header */ const S: &str = \\\"POLYITCH-BRAG: REMIX\\\";"),Scope::Tooling);'
assert s.count(a)==1;s=s.replace(a,b);p.write_text(s,encoding='utf-8');print('BLOCK-SCOPE-BOUNDARY-OK')
