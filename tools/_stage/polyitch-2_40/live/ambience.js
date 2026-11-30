import * as THREE from 'three';
import { RANGES, rangeFor, visitorPose, DETAIL } from './detail.js';
import { paintRangeStrip } from './range-art.js';
import { loadHouseArt } from './house-art.js';

export function createAmbience(view) {
  const strip = document.createElement('canvas'); strip.width = 320; strip.height = 64;
  paintRangeStrip(strip.getContext('2d'));
  const textures = RANGES.map((r, i) => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    c.getContext('2d').drawImage(strip, i * 64, 0, 64, 64, 0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(5, 4);
    tex.magFilter = THREE.NearestFilter;
    return tex;
  });
  loadHouseArt('range-stone', './assets/ranges/range-stone.png', 320, 64, 'tld').then(img => {
    if (!img) return;
    textures.forEach((t, i) => { const ctx = t.image.getContext('2d'); ctx.clearRect(0, 0, 64, 64); ctx.drawImage(img, i * 64, 0, 64, 64, 0, 0, 64, 64); t.needsUpdate = true; });
  });
  let current = '';
  const visitors = new Map();
  const geometry = new THREE.BoxGeometry(1, 1, 1);
  function part(root, color, x, y, z, w, h, d) {
    const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color }));
    mesh.position.set(x, y, z); mesh.scale.set(w, h, d); root.add(mesh); return mesh;
  }
  for (const r of RANGES.slice(1)) {
    const group = new THREE.Group(); group.visible = false;
    const moving = [];
    if (r.visitor === 'lantern') {
      part(group, '#eecb73', 0, 0, 0, 0.5, 0.8, 0.5);
      for (const x of [-0.4, 0.4]) part(group, '#405148', x, 0, 0, 0.12, 1.2, 0.7);
      for (const y of [-0.6, 0.6]) part(group, '#829583', 0, y, 0, 1, 0.15, 0.8);
      part(group, '#829583', 0, 0.9, 0, 0.16, 0.5, 0.16);
    } else if (r.visitor === 'tablet') {
      part(group, '#bd955d', 0, 0, 0, 1.6, 1.8, 0.32);
      for (let y = -0.5; y <= 0.5; y += 0.5) for (let x = -0.5; x <= 0.5; x += 0.5) {
        const p = part(group, '#684b39', x, y, 0.18, 0.12, 0.28, 0.06); p.rotation.z = -0.6;
      }
    } else if (r.visitor === 'fish') {
      part(group, '#8bc6c5', 0, 0, 0, 1.5, 0.6, 0.5);
      moving.push(part(group, '#c8e3cc', -0.9, 0, 0, 0.4, 0.9, 0.15));
      part(group, '#152c37', 0.5, 0.1, 0.26, 0.12, 0.12, 0.06);
      part(group, '#b0d4d0', 0, 0.45, 0, 0.5, 0.25, 0.12);
    } else {
      part(group, '#9286ae', 0, 0, 0, 0.8, 1, 0.6);
      for (const x of [-0.25, 0.25]) {
        part(group, '#e5dcc3', x, 0.35, 0.34, 0.35, 0.35, 0.1);
        part(group, '#282231', x, 0.35, 0.41, 0.12, 0.18, 0.06);
        part(group, '#9286ae', x, 0.8, 0, 0.2, 0.35, 0.4);
      }
      for (const x of [-0.8, 0.8]) moving.push(part(group, '#b0a4c3', x, 0, 0, 0.8, 0.2, 0.7));
      part(group, '#c6a16a', 0, 0.05, 0.42, 0.16, 0.2, 0.18);
    }
    view.scene.add(group); visitors.set(r.visitor, { group, moving });
  }
  let active = null, began = 0;
  return {
    dress(id) {
      if (id === current) return;
      current = id;
      const r = rangeFor(id), i = RANGES.indexOf(r);
      view.scene.background.set(r.sky); view.scene.fog.color.set(r.sky);
      view.stoneMats.forEach(m => { m.color.set(r.wall); m.map = textures[i]; m.needsUpdate = true; });
    },
    summon(kind, now) {
      if (active) active.group.visible = false;
      active = visitors.get(kind); began = now;
      if (active) { active.kind = kind; active.group.visible = true; }
    },
    reset() { if (active) active.group.visible = false; active = null; },
    update(now) {
      if (!active) return;
      const seconds = (now - began) / 1000;
      const p = visitorPose(active.kind, seconds);
      active.group.position.set(p.x, p.y, 0); active.group.scale.setScalar(p.scale);
      active.group.rotation.set(0, 0.5 + p.turn, active.kind === 'lantern' ? p.turn : 0);
      const flap = (DETAIL.pulse(Math.floor(seconds * 60), 24) / 1000 - 0.5) * 1.8;
      active.moving.forEach((m, i) => { m.rotation.z = flap * (i ? -1 : 1); });
      if (seconds >= 2.8) { active.group.visible = false; active = null; }
    },
  };
}
