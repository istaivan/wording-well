import * as THREE from 'three';
import { loadHouseArt } from './house-art.js';
import { THEMES } from './rounds.js';
export const TOPIC_ART = { shader:'fallback', atlas:'loading' };
export function createTopicArt(view) {
  const uniforms={phase:{value:0},tint:{value:new THREE.Color('#a99464')}};
  const fallback=new THREE.MeshBasicMaterial({color:'#a99464',transparent:true,opacity:0.12,depthWrite:false,side:THREE.DoubleSide});
  const halo=new THREE.Mesh(new THREE.RingGeometry(5.6,5.75,64),fallback);
  halo.rotation.x=-Math.PI/2;halo.position.y=0.205;view.floorGroup.add(halo);
  Promise.all(['topic.vert','topic.frag'].map(async f=>{const r=await fetch(new URL('./shaders/'+f,import.meta.url));if(!r.ok)throw Error('absent');return r.text();})).then(([vertexShader,fragmentShader])=>{
    halo.material=new THREE.ShaderMaterial({vertexShader,fragmentShader,uniforms,transparent:true,depthWrite:false,side:THREE.DoubleSide});
    TOPIC_ART.shader='GLSL';
  }).catch(()=>{});
  const panel=document.getElementById('topicseal'),ctx=panel.getContext('2d');
  let atlas=null,last=-1;
  loadHouseArt('topic-seals','./assets/ranges/topic-seals.png',576,64,'doi').then(img=>{atlas=img;TOPIC_ART.atlas=img?'ready':'fallback';last=-1;});
  return { update(g) {
    const index=THEMES.findIndex(t=>t.id===g.theme?.id);
    uniforms.phase.value=(g.clock||0)*0.3;uniforms.tint.value.setHSL((index*0.618)%1,0.35,0.65);
    halo.visible=!!g.honey;
    if(index!==last){last=index;ctx.clearRect(0,0,32,32);
      if(atlas&&index>=0)ctx.drawImage(atlas,(index%18)*32,Math.floor(index/18)*32,32,32,0,0,32,32);
      else{ctx.strokeStyle='#d9b873';ctx.strokeRect(3,3,26,26);ctx.fillStyle='#d9b873';ctx.font='bold 14px Georgia';ctx.textAlign='center';ctx.fillText(String(index+1),16,21);}
    }
  }};
}
