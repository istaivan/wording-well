// The cat range. A theme word brings the cat out of a dust, it paws and frizzes, then a different dust takes it.

import * as THREE from "three";
const materials = new Map(), shapes = new Map();

function box(w, h, d, color, x, y, z) {
  const key = [w,h,d].join(':');
  if (!shapes.has(key)) shapes.set(key, new THREE.BoxGeometry(w,h,d));
  if (!materials.has(color)) materials.set(color, new THREE.MeshBasicMaterial({color}));
  const mesh = new THREE.Mesh(
    shapes.get(key),
    materials.get(color),
  );
  mesh.position.set(x, y, z);
  return mesh;
}

export function createMascot(scene) {
  const root = new THREE.Group();
  root.name = 'WellCat';
  root.visible = false;
  root.position.set(0, 7.2, 0);
  const body = box(1.5, 0.7, 0.62, "#c4a574", 0, 0, 0);
  const head = box(0.72, 0.62, 0.62, "#d2b48c", 0.85, 0.35, 0);
  head.name = 'CatHead';
  head.add(box(0.12, 0.28, 0.12, "#c4a574", -0.18, 0.4, 0.16));
  head.add(box(0.12, 0.28, 0.12, "#c4a574", 0.18, 0.4, 0.16));
  head.add(box(0.08, 0.08, 0.04, "#1a1218", 0.16, 0.08, 0.28));
  head.add(box(0.08, 0.08, 0.04, "#1a1218", 0.16, 0.08, -0.28));
  // Paired muzzle, pink nose, ear linings, and whiskers read from either side.
  head.add(box(0.2, 0.17, 0.42, '#efe6d6', 0.4, -0.1, 0));
  head.add(box(0.05, 0.08, 0.12, '#c9787b', 0.51, -0.04, 0));
  for (const side of [-1, 1]) {
    head.add(box(0.08, 0.16, 0.06, '#c9787b', side * 0.18, 0.41, 0.23));
    for (const y of [-0.12, -0.04]) {
      const whisker = box(0.36, 0.018, 0.018, '#efe6d6', 0.34, y, side * 0.4);
      whisker.rotation.y = side * 0.45; head.add(whisker);
    }
    for (const x of [-0.5, 0.4]) {
      if (x > 0 && side > 0) continue; // This foreleg is the animated paw below.
      const leg = box(0.24, 0.38, 0.22, '#b8956a', x, -0.45, side * 0.23);
      leg.name = 'CatLeg'; root.add(leg);
      root.add(box(0.32, 0.14, 0.25, '#efe6d6', x + 0.05, -0.65, side * 0.23));
    }
    for (let stripe = 0; stripe < 3; stripe++) body.add(box(0.13, 0.42, 0.018, '#866849', -0.38 + stripe * 0.32, 0.08, side * 0.315));
  }
  const shoulder = new THREE.Group();
  shoulder.name = 'CatPawJoint';
  shoulder.position.set(0.7, -0.1, 0.28);
  const paw = box(0.22, 0.55, 0.22, "#b8956a", 0.1, -0.2, 0);
  paw.name = 'CatLeg';
  paw.add(box(0.32, 0.14, 0.25, '#efe6d6', 0.05, -0.3, 0));
  shoulder.add(paw);
  const tail = box(0.16, 0.9, 0.16, "#c4a574", -0.7, 0.45, 0);
  tail.name = 'CatTail';
  tail.add(box(0.28, 0.17, 0.17, '#866849', 0.07, 0.48, 0));
  tail.rotation.z = 0.6;
  root.add(body, head, shoulder, tail);
  const dust = [];
  for (let i = 0; i < 14; i++) {
    const mote = box(0.16, 0.16, 0.16, i % 2 ? "#f3e2a4" : "#efe6d6", 0, 0, 0);
    mote.userData.ang = (i / 14) * Math.PI * 2;
    root.add(mote);
    dust.push(mote);
  }
  scene.add(root);
  let t0 = 0;
  let playing = false;

  function placeDust(u, leaving) {
    for (const mote of dust) {
      const a = mote.userData.ang;
      const spread = leaving ? 0.4 + u * 2.4 : (1 - u) * 1.6;
      const lift = leaving ? u * 1.8 : (1 - u) * 0.4;
      mote.position.set(Math.cos(a) * spread, lift, Math.sin(a) * spread);
      mote.scale.setScalar(leaving ? 1 - u * 0.5 : 0.4 + u);
    }
  }

  return {
    root,
    summon(now) {
      playing = true;
      t0 = now;
      root.visible = true;
      root.scale.setScalar(0.15);
    },
    update(now) {
      if (!playing) return;
      const t = (now - t0) / 1000;
      if (t >= 2.6) {
        playing = false;
        root.visible = false;
        return;
      }
      if (t < 0.35) {
        const u = t / 0.35;
        root.scale.setScalar(0.15 + u * 0.85);
        placeDust(u, false);
        shoulder.rotation.x = 0;
      } else if (t < 1.35) {
        root.scale.setScalar(1);
        placeDust(1, false);
        shoulder.rotation.x = Math.sin((t - 0.35) * 10) * 0.9;
        tail.rotation.z = 0.6;
      } else if (t < 1.9) {
        const j = Math.sin(t * 40) * 0.06;
        root.scale.set(1 + j, 1 - j, 1);
        tail.rotation.z = 0.6 + Math.sin(t * 28) * 0.5;
        shoulder.rotation.x = 0.2;
        placeDust(1, false);
      } else {
        const u = (t - 1.9) / 0.7;
        root.scale.setScalar(1 - u);
        placeDust(u, true);
      }
      root.rotation.y = 0.5;
    },
  };
}
