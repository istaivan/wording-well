// Persistent run tickets select distinct openings; test fixtures remain seeded.
import { createBoard } from './bonuses.js';
import { MARKS } from './tallies.js';
import { THEMES } from './rounds.js';
import { FLOOR, LAST } from './geom.js';

export const OPENING_KEY='wording-well-openings';
export const GUARD_KEY=OPENING_KEY+'-guard';
// A large stride spreads adjacent tickets across the whole arrangement space.
// Its only prime factor exceeds every factorial factor, so it never repeats early.
const STEP=1000000007n ** 37n;
const facts=[1n];
function factorial(n){for(let i=facts.length;i<=n;i++)facts[i]=facts[i-1]*BigInt(i);return facts[n];}
function countWays(counts){let n=0,den=1n;for(const c of counts){n+=c;den*=factorial(c);}return factorial(n)/den;}
function orderedSlots(n,k){let out=1n;for(let i=0;i<k;i++)out*=BigInt(n-i);return out;}
function permutation(items,rank){
  const left=items.slice(),out=[];
  while(left.length){const block=factorial(left.length-1),i=Number(rank/block);rank%=block;out.push(left.splice(i,1)[0]);}
  return out;
}
function placement(items,k,rank){
  const left=items.slice(),out=[];
  for(let i=0;i<k;i++){const block=orderedSlots(left.length-1,k-i-1),at=Number(rank/block);rank%=block;out.push(left.splice(at,1)[0]);}
  return out;
}
function multiset(symbols,counts,rank){
  const left=counts.slice(),out=[];let n=left.reduce((a,b)=>a+b,0),total=countWays(left);
  while(n){for(let i=0;i<left.length;i++)if(left[i]){
    const ways=total*BigInt(left[i])/BigInt(n);
    if(rank<ways){out.push(symbols[i]);left[i]--;n--;total=ways;break;}rank-=ways;
  }}return out;
}
function read(raw){
  if(raw==null)return null;
  const s=JSON.parse(raw);
  if(s.schema!==1||typeof s.next!=='string'||!/^(0|[1-9]\d*)$/.test(s.next)||typeof s.salt!=='string'||! /^[0-9a-f]{128}$/.test(s.salt))throw Error('invalid opening journal');
  return s;
}
export function entropy(){
  const words=new Uint32Array(16);globalThis.crypto.getRandomValues(words);
  return [...words].map(n=>n.toString(16).padStart(8,'0')).join('');
}
function freshHistorySalt(random,epoch){
  if(typeof random!=='string'||! /^[0-9a-f]{128}$/.test(random)||!Number.isSafeInteger(epoch))throw Error('invalid fresh opening seed');
  // XOR preserves all 512 random bits; the odd stride spreads epoch milliseconds.
  // Time is an independent hedge against repeated entropy after saved-data deletion.
  const timed=(BigInt(epoch)*STEP)&((1n<<512n)-1n);
  return (BigInt('0x'+random)^timed).toString(16).padStart(128,'0');
}
export function reserveStoredOpening(store,random=entropy,now=Date.now){
  const raw=[store.getItem(OPENING_KEY),store.getItem(GUARD_KEY)],states=[];
  for(const s of raw)try{const v=read(s);if(v)states.push(v);}catch{ /* the other journal is the recovery lane */ }
  if(!states.length&&raw.some(s=>s!=null))throw Error('opening journals cannot be read');
  if(states.length===2&&states[0].salt!==states[1].salt)throw Error('opening journals disagree');
  const state=states.length?states.reduce((a,b)=>BigInt(a.next)>BigInt(b.next)?a:b):{schema:1,next:'0',salt:freshHistorySalt(random(),now())};
  const ticket={salt:state.salt,ordinal:state.next};
  const saved=JSON.stringify({...state,next:(BigInt(state.next)+1n).toString()});
  // Commit before exposing the opening. The guard prevents stale-backup reuse.
  store.setItem(OPENING_KEY,saved);store.setItem(GUARD_KEY,saved);
  if(store.getItem(OPENING_KEY)!==saved||store.getItem(GUARD_KEY)!==saved)throw Error('opening reservation was not saved');
  return ticket;
}
export async function reserveOpening(){
  if(globalThis.window?.dpsDesktop?.reserveOpening)return window.dpsDesktop.reserveOpening();
  const reserve=()=>reserveStoredOpening(localStorage);
  return globalThis.navigator?.locks? navigator.locks.request(OPENING_KEY,reserve):reserve();
}

export function openingFromTicket(ticket){
  const ordinal=BigInt(ticket.ordinal),salt=BigInt('0x'+ticket.salt);
  const slots=Array.from({length:FLOOR*FLOOR},(_,i)=>[i%FLOOR,Math.floor(i/FLOOR)]);
  const stoneCapacity=orderedSlots(slots.length,5),topicCapacity=factorial(THEMES.length);
  if(ordinal<0n||ordinal>=stoneCapacity||ordinal>=topicCapacity)throw Error('unique opening space exhausted');
  const stones=placement(slots,5,(salt+ordinal*STEP)%stoneCapacity);
  const board=createBoard(),center=(FLOOR-1)/2,centerKey=center+','+center,reserved=new Set([centerKey]);
  for(const mark of MARKS){let{x,z}=mark;for(let i=0;i<4;i++){reserved.add(x+','+z);[x,z]=[z,LAST-x];}}
  const spots=slots.map(([x,z])=>x+','+z).filter(p=>!reserved.has(p));
  const inventory=new Map();for(const kind of board.cells.values())if(kind!=='keystone')inventory.set(kind,(inventory.get(kind)||0)+1);
  const symbols=['',...inventory.keys()],counts=[spots.length-(board.cells.size-1),...inventory.values()];
  const pattern=multiset(symbols,counts,(salt+ordinal*STEP)%countWays(counts));
  board.cells=new Map([[centerKey,'keystone']]);pattern.forEach((kind,i)=>{if(kind)board.cells.set(spots[i],kind);});
  board.shuffleSeed=Number((salt+ordinal*STEP)&0xffffffffn);
  const base=permutation(THEMES.map((_,i)=>i),salt%topicCapacity);
  const first=base[Number(ordinal%BigInt(base.length))];
  const rest=base.filter(i=>i!==first),rank=(salt+ordinal*STEP)%factorial(rest.length);
  const topicOrder=[first,...permutation(rest,rank)];
  return {board,stones,topicOrder,topicSeed:board.shuffleSeed,seed:Number((salt/4294967296n+ordinal*STEP)&0xffffffffn),ordinal:ticket.ordinal};
}

export function selfCheck(){
  const failed=[],data=new Map(),store={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
  const floors=new Set(),boards=new Set(),topics=new Set();let last=-1,previous=null;
  const inventory=b=>JSON.stringify([...b.cells.values()].sort());
  const expected=inventory(createBoard());
  for(let i=0;i<128;i++){
    // Recreate the store adapter as a cold boot would, with constant entropy.
    const ticket=reserveStoredOpening({...store},()=> '0123456789abcdef'.repeat(8),()=>0),p=openingFromTicket(ticket);
    const signatures=[JSON.stringify(p.stones),JSON.stringify([...p.board.cells]),p.topicOrder.join(',')];
    for(const [set,sig]of [[floors,signatures[0]],[boards,signatures[1]],[topics,signatures[2]]]){if(set.has(sig))failed.push('repeated opening');set.add(sig);}
    if(p.topicOrder[0]===last)failed.push('consecutive first topic repeated');last=p.topicOrder[0];
    if(previous&&p.topicOrder.filter((v,i)=>v!==previous[i]).length<THEMES.length/2)failed.push('topic progression barely reshuffled');
    previous=p.topicOrder;
    if(new Set(p.topicOrder).size!==THEMES.length||inventory(p.board)!==expected||p.board.cells.get('7,7')!=='keystone')failed.push('opening inventory');
    for(const m of MARKS){let{x,z}=m;for(let j=0;j<4;j++){if(p.board.cells.has(x+','+z))failed.push('shop mark covered');[x,z]=[z,LAST-x];}}
    if(i%THEMES.length===THEMES.length-1&&new Set([...topics].slice(-THEMES.length).map(s=>s.split(',')[0])).size!==THEMES.length)failed.push('starting topics did not cycle');
  }
  const saved=data.get(OPENING_KEY);data.set(OPENING_KEY,'broken');
  const recovered=reserveStoredOpening(store);if(recovered.ordinal!=='128')failed.push('guard reused an opening');
  data.set(OPENING_KEY,saved); // a stale primary must lose to the newer guard
  if(reserveStoredOpening(store).ordinal!=='129')failed.push('stale primary won');
  let refused=false;try{reserveStoredOpening({getItem:()=>null,setItem:()=>{}},()=> '0'.repeat(128));}catch{refused=true;}
  if(!refused)failed.push('unsaved ticket exposed');
  const cleared=new Map(),emptyStore={getItem:k=>cleared.get(k)??null,setItem:(k,v)=>cleared.set(k,v)};
  const freshFloors=new Set(),freshBoards=new Set(),freshTopics=new Set(),salts=new Set();
  for(let i=0;i<64;i++){
    cleared.clear(); // erase both journals as clearing all site/app data would
    const ticket=reserveStoredOpening(emptyStore,()=> '12345678'.repeat(16),()=>1791280000000+i),p=openingFromTicket(ticket);
    for(const [set,sig]of [[salts,ticket.salt],[freshFloors,JSON.stringify(p.stones)],[freshBoards,JSON.stringify([...p.board.cells])],[freshTopics,p.topicOrder.join(',')]]){
      if(set.has(sig))failed.push('epoch reset repeated an opening');set.add(sig);
    }
    if(ticket.ordinal!=='0')failed.push('cleared history retained its counter');
    const resumed=reserveStoredOpening(emptyStore,()=>{throw Error('retained history requested entropy');},()=>{throw Error('retained history requested time');});
    if(resumed.salt!==ticket.salt||resumed.ordinal!=='1')failed.push('epoch changed retained history');
  }
  cleared.clear();const sameTimeA=reserveStoredOpening(emptyStore,()=> '0'.repeat(128),()=>1791280000000);
  cleared.clear();const sameTimeB=reserveStoredOpening(emptyStore,()=> 'f'.repeat(128),()=>1791280000000);
  if(sameTimeA.salt===sameTimeB.salt)failed.push('epoch replaced random entropy');
  return failed;
}
