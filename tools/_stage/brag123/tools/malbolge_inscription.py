"""Generate strict Malbolge: every byte is legal at its load address.

Unlike the inherited data-table generator, this searches only linear executable
instructions; no arbitrary printable data cells can fail the VM load validator.
"""
from collections import deque
from pathlib import Path
from malbolge_gen import byte_for, crazy, rotr, run, XLAT1

program=[];acc=0
for target in b'WORDS GROW':
    q=deque([(acc,[])])
    seen=set();solution=None
    while q:
        a,ops=q.popleft();pos=len(program)+len(ops)
        if a%256==target: solution=(a,ops);break
        if len(ops)>=120:continue
        for op in ['*','p','o']:
            b=byte_for(op,pos)
            value=rotr(b) if op=='*' else crazy(a,b) if op=='p' else a
            key=(value,len(ops)+1)
            if key not in seen:seen.add(key);q.append((value,ops+[op]))
    if solution is None:raise RuntimeError('no strict plan for '+str(target))
    acc,ops=solution
    for op in ops+['<']:program.append(byte_for(op,len(program)))
program.append(byte_for('v',len(program)))
assert all(XLAT1[(b-33+i)%94] in 'ji*p</vo' for i,b in enumerate(program))
source=''.join(map(chr,program));out,halted,steps=run(source)
assert out==b'WORDS GROW' and halted==1,(out,halted)
root=Path(__file__).resolve().parent.parent
(root/'malbolge/inscription.mb').write_text(source,encoding='ascii')
(root/'live/polyitch/enrichment/inscription.mb').write_text(source,encoding='ascii')
print('STRICT-MALBOLGE-OK',len(program),steps)
