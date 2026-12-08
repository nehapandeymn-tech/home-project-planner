import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const host = document.getElementById('viz');
const $ = (s, r = host) => r.querySelector(s);

const SHADES = [['Ivory', '#f2ead8'], ['Warm white', '#f7f3ea'], ['Sage', '#b9c7ad'], ['Sky', '#b8d3e6'], ['Blush', '#eccfc4'], ['Sand', '#dcc7a4'], ['Dove grey', '#cfd1d2'], ['Mint', '#cfe6d8']];
const ACCENTS = [['None', ''], ['Terracotta', '#b9603f'], ['Deep teal', '#1f5d63'], ['Mustard', '#c9962b'], ['Navy', '#27364f'], ['Olive', '#6c7446'], ['Plum', '#6a3f57']];
const CABINETS = [['White', '#f1efe9'], ['Oak', '#c49a6c'], ['Walnut', '#6e4b33'], ['Sage', '#9fb09a'], ['Navy', '#2c3e57'], ['Charcoal', '#3a3d42']];
const COUNTERS = [['Black granite', '#1d1e20'], ['White quartz', '#ecebe7'], ['Grey stone', '#8d8f92']];
const WTILES = [['White gloss', '#f3f3f0'], ['Beige', '#e2d6c2'], ['Light grey', '#cfd2d4'], ['Aqua', '#bfdedd'], ['Slate', '#6f7880']];
const FTILES = [['Grey anti-skid', '#7c7f83'], ['Sand', '#b9a88c'], ['Charcoal', '#44474b']];

const KINDS = {
  living: { label: 'Living room', size: [4.2, 3.6, 2.8], opts: { wall: '#b9c7ad', accent: '#1f5d63', finish: 'matt' } },
  kitchen: { label: 'Kitchen', size: [3.0, 3.0, 2.8], opts: { cabinet: '#9fb09a', counter: '#1d1e20', wall: '#f7f3ea' } },
  bathroom: { label: 'Bathroom', size: [1.8, 2.4, 2.7], opts: { wtile: '#bfdedd', ftile: '#7c7f83' } }
};
const TPL_KIND = { kitchen: 'kitchen', painting: 'living', bathroom: 'bathroom', blank: 'living' };

let cfg = null, projectId = null, mode = 'compare', split = 0.5;
let renderer, camera, controls, sceneB, sceneA, needs = true;

// ---------- small builders
const mat = (color, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.85, metalness: 0 }, o));
function box(g, w, h, d, m, x, y, z) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m.isMaterial ? m : mat(m)); b.position.set(x, y + h / 2, z); b.castShadow = true; b.receiveShadow = true; g.add(b); return b; }
function wall(g, w, h, m, x, y, z, ry = 0, rx = 0) { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m.isMaterial ? m : mat(m)); p.position.set(x, y, z); p.rotation.set(rx, ry, 0); p.receiveShadow = true; g.add(p); return p; }
function tiles(color, line, rx, ry, size = 128) {
  const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d');
  x.fillStyle = color; x.fillRect(0, 0, size, size); x.strokeStyle = line; x.lineWidth = 3; x.strokeRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function stains(g, W, D, H, n = 7) {
  const m = new THREE.MeshBasicMaterial({ color: '#6b5a3a', transparent: true, opacity: 0.16, depthWrite: false });
  const spots = [[-0.3, 0.75, 0.5], [0.25, 0.35, 0.35], [0.05, 0.85, 0.28], [-0.1, 0.2, 0.42], [0.38, 0.7, 0.3], [-0.38, 0.4, 0.3], [0.15, 0.6, 0.22]];
  spots.slice(0, n).forEach(([u, v, r], i) => {
    const c = new THREE.Mesh(new THREE.CircleGeometry(r, 24), m); c.scale.set(1.5, 1, 1);
    if (i % 2 === 0) c.position.set(u * W, v * H, -D / 2 + 0.006); else { c.position.set(-W / 2 + 0.006, v * H, u * D); c.rotation.y = Math.PI / 2; }
    g.add(c);
  });
}
function shell(g, W, D, H, m) { // inward-facing walls: the ones between you and the room disappear
  wall(g, W, H, m.back, 0, H / 2, -D / 2);
  wall(g, D, H, m.left, -W / 2, H / 2, 0, Math.PI / 2);
  wall(g, D, H, m.right || m.left, W / 2, H / 2, 0, -Math.PI / 2);
  wall(g, W, H, m.front || m.left, 0, H / 2, D / 2, Math.PI);
  wall(g, W, D, m.floor, 0, 0, 0, 0, -Math.PI / 2);
  wall(g, W, D, m.ceil, 0, H, 0, 0, Math.PI / 2);
}

// ---------- rooms
function living(after, W, D, H, o) {
  const g = new THREE.Group(); const rough = o.finish === 'sheen' ? 0.45 : 0.95;
  const wallM = after ? mat(o.wall, { roughness: rough }) : mat('#d6c9a0', { roughness: 1 });
  const backM = after && o.accent ? mat(o.accent, { roughness: rough }) : wallM;
  shell(g, W, D, H, { back: backM, left: wallM, floor: mat('#ffffff', { map: tiles('#d9cdb8', '#b9ad98', W / 0.6, D / 0.6), roughness: 0.6 }), ceil: mat(after ? '#fbfaf7' : '#dcd6c4') });
  if (!after) stains(g, W, D, H);
  const skirt = after ? '#f4f2ec' : '#b9ae93';
  box(g, W, 0.09, 0.02, skirt, 0, 0, -D / 2 + 0.01); box(g, 0.02, 0.09, D, skirt, -W / 2 + 0.01, 0, 0);
  // sofa
  const sf = mat('#6f7780'), z0 = -D / 2 + 0.55;
  box(g, 2.0, 0.42, 0.85, sf, -0.3, 0, z0); box(g, 2.0, 0.45, 0.2, sf, -0.3, 0.42, z0 - 0.33); box(g, 0.2, 0.6, 0.85, sf, -1.4, 0, z0); box(g, 0.2, 0.6, 0.85, sf, 0.8, 0, z0);
  box(g, 0.45, 0.14, 0.4, '#d9b46a', -0.9, 0.42, z0 + 0.05); box(g, 0.45, 0.14, 0.4, '#e8e2d2', 0.3, 0.42, z0 + 0.05);
  box(g, 2.6, 0.015, 1.7, '#a9b0a2', -0.3, 0, z0 + 1.2); box(g, 1.0, 0.34, 0.55, '#7a5c3e', -0.3, 0.015, z0 + 1.25);
  // tv unit on the left wall
  box(g, 0.4, 0.45, 1.7, '#5b4532', -W / 2 + 0.22, 0, 0.5); box(g, 0.05, 0.7, 1.2, '#16171a', -W / 2 + 0.06, 0.9, 0.5);
  // door on back wall, window on right wall
  box(g, 0.9, 2.05, 0.05, after ? '#f4f2ec' : '#8a6a48', W / 2 - 0.75, 0, -D / 2 + 0.03);
  box(g, 0.06, 1.25, 1.5, after ? '#f4f2ec' : '#b9ae93', W / 2 - 0.03, 0.95, 0.2);
  box(g, 0.07, 1.1, 1.35, mat('#cfe6f5', { emissive: '#9fc9e6', emissiveIntensity: 0.6, roughness: 0.2 }), W / 2 - 0.03, 1.02, 0.2);
  // art above the sofa, plant in the corner
  box(g, 0.6, 0.8, 0.03, '#2b2b2b', -0.75, 1.25, -D / 2 + 0.02); box(g, 0.5, 0.7, 0.035, '#e9dfc9', -0.75, 1.3, -D / 2 + 0.022);
  box(g, 0.6, 0.8, 0.03, '#2b2b2b', 0.05, 1.25, -D / 2 + 0.02); box(g, 0.5, 0.7, 0.035, '#c9d8cf', 0.05, 1.3, -D / 2 + 0.022);
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.35, 20), mat('#c8744f')); pot.position.set(-W / 2 + 0.4, 0.175, -D / 2 + 0.4); pot.castShadow = true; g.add(pot);
  const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.38, 16, 12), mat('#4f7d52')); leaf.position.set(-W / 2 + 0.4, 0.75, -D / 2 + 0.4); leaf.scale.y = 1.3; leaf.castShadow = true; g.add(leaf);
  return g;
}

function kitchen(after, W, D, H, o) {
  const g = new THREE.Group(); const zb = -D / 2, xl = -W / 2;
  const wallM = after ? mat(o.wall) : mat('#d2c7a6', { roughness: 1 });
  const floorM = after ? mat('#ffffff', { map: tiles('#d8d5cf', '#b5b2ab', W / 0.6, D / 0.6), roughness: 0.5 }) : mat('#a99f8b', { roughness: 1 });
  shell(g, W, D, H, { back: wallM, left: wallM, floor: floorM, ceil: mat(after ? '#fbfaf7' : '#d9d2bf') });
  const fridge = mat(after ? '#c9cdd2' : '#bfc0b6', { metalness: after ? 0.5 : 0.1, roughness: 0.4 });
  box(g, 0.7, 1.8, 0.68, fridge, W / 2 - 0.36, 0, zb + 0.35);
  box(g, 0.06, 1.25, 1.2, after ? '#f4f2ec' : '#b9ae93', W / 2 - 0.03, 1.0, 0.5);
  box(g, 0.07, 1.1, 1.05, mat('#cfe6f5', { emissive: '#9fc9e6', emissiveIntensity: 0.6, roughness: 0.2 }), W / 2 - 0.03, 1.07, 0.5);
  if (!after) {
    stains(g, W, D, H);
    const run = W - 0.9;
    box(g, run, 0.08, 0.6, '#8f8a80', xl + run / 2, 0.78, zb + 0.3);
    [0.1, run / 2, run - 0.1].forEach(x => box(g, 0.12, 0.78, 0.55, '#9a6b52', xl + x, 0, zb + 0.3));
    box(g, 1.6, 0.04, 0.25, '#7a5c3e', xl + 1.0, 1.4, zb + 0.13); box(g, 1.6, 0.04, 0.25, '#7a5c3e', xl + 1.0, 1.78, zb + 0.13);
    box(g, 0.55, 0.1, 0.35, '#3b3b3b', xl + 1.3, 0.86, zb + 0.3);
    [[0.5, '#b5524a'], [0.8, '#d6c08a'], [1.3, '#6f8fa6']].forEach(([x, c]) => { const j = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.2, 14), mat(c)); j.position.set(xl + x, 1.54, zb + 0.13); j.castShadow = true; g.add(j); });
    return g;
  }
  const cab = mat(o.cabinet, { roughness: 0.6 }), top = mat(o.counter, { roughness: 0.25, metalness: 0.1 }), dark = mat('#000000', { transparent: true, opacity: 0.18 });
  const run = W - 0.75, hx = xl + run / 2 + 0.2;
  // base units, back wall and left wall (L shape)
  box(g, run, 0.82, 0.58, cab, xl + run / 2, 0.06, zb + 0.3); box(g, run, 0.06, 0.5, '#2b2b2b', xl + run / 2, 0, zb + 0.28);
  box(g, 0.58, 0.82, D - 0.62, cab, xl + 0.3, 0.06, zb + 0.6 + (D - 0.62) / 2); box(g, 0.5, 0.06, D - 0.62, '#2b2b2b', xl + 0.28, 0, zb + 0.6 + (D - 0.62) / 2);
  box(g, run + 0.02, 0.04, 0.62, top, xl + run / 2, 0.88, zb + 0.31); box(g, 0.62, 0.04, D - 0.6, top, xl + 0.31, 0.88, zb + 0.6 + (D - 0.6) / 2);
  for (let x = 0.6; x < run - 0.2; x += 0.6) box(g, 0.012, 0.74, 0.012, dark, xl + x, 0.1, zb + 0.595);
  for (let z = 0.9; z < D - 0.3; z += 0.6) box(g, 0.012, 0.74, 0.012, dark, xl + 0.595, 0.1, zb + z);
  // backsplash
  const bs = c => mat('#ffffff', { map: tiles('#eeeae2', '#c9c4b8', c / 0.15, 0.55 / 0.15, 64), roughness: 0.3 });
  wall(g, run, 0.55, bs(run), xl + run / 2, 1.195, zb + 0.004); wall(g, D, 0.55, bs(D), xl + 0.004, 1.195, 0, Math.PI / 2);
  // wall units with a gap for the chimney
  const wl = hx - 0.35 - xl, wr = xl + run - (hx + 0.35);
  if (wl > 0.3) box(g, wl, 0.7, 0.34, cab, xl + wl / 2, 1.47, zb + 0.17);
  if (wr > 0.3) box(g, wr, 0.7, 0.34, cab, hx + 0.35 + wr / 2, 1.47, zb + 0.17);
  box(g, 0.34, 0.7, D * 0.55, cab, xl + 0.17, 1.47, zb + 0.34 + D * 0.275);
  const steel = mat('#b9bdc2', { metalness: 0.7, roughness: 0.3 });
  box(g, 0.62, 0.12, 0.48, steel, hx, 1.5, zb + 0.24); box(g, 0.25, 0.55, 0.25, steel, hx, 1.62, zb + 0.13);
  box(g, 0.6, 0.02, 0.5, '#101113', hx, 0.92, zb + 0.3);
  [[-0.17, 0.1], [0.17, 0.1], [0, -0.1]].forEach(([dx, dz]) => { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.015, 20), mat('#3a3c40')); r.position.set(hx + dx, 0.945, zb + 0.3 + dz); g.add(r); });
  // sink on the left run
  box(g, 0.42, 0.02, 0.6, steel, xl + 0.31, 0.905, zb + 1.5); box(g, 0.34, 0.03, 0.5, '#6d7176', xl + 0.31, 0.9, zb + 1.5);
  box(g, 0.03, 0.28, 0.03, steel, xl + 0.1, 0.92, zb + 1.5); box(g, 0.18, 0.03, 0.03, steel, xl + 0.18, 1.19, zb + 1.5);
  return g;
}

function bathroom(after, W, D, H, o) {
  const g = new THREE.Group(); const zb = -D / 2, xl = -W / 2;
  const t = (w, h) => mat('#ffffff', { map: tiles(o.wtile, '#00000030', w / 0.3, h / 0.3, 64), roughness: 0.25 });
  const m = after
    ? { back: t(W, H), left: t(D, H), right: t(D, H), front: t(W, H), floor: mat('#ffffff', { map: tiles(o.ftile, '#00000040', W / 0.3, D / 0.3, 64), roughness: 0.8 }), ceil: mat('#fbfaf7') }
    : { back: mat('#cfc8b4', { roughness: 1 }), left: mat('#cfc8b4', { roughness: 1 }), floor: mat('#9b9484', { roughness: 1 }), ceil: mat('#d6d0bf') };
  shell(g, W, D, H, m);
  if (!after) stains(g, W, D, H, 6);
  const white = mat(after ? '#fbfbf9' : '#d9d5c8', { roughness: 0.3 });
  // WC on the back wall
  box(g, 0.38, 0.4, 0.55, white, W / 2 - 0.4, 0, zb + 0.42); box(g, 0.4, 0.38, 0.18, white, W / 2 - 0.4, 0.4, zb + 0.1); box(g, 0.4, 0.03, 0.45, white, W / 2 - 0.4, 0.4, zb + 0.44);
  // basin and mirror on the left wall
  box(g, 0.42, 0.14, 0.5, white, xl + 0.23, 0.74, 0.35);
  if (after) { box(g, 0.4, 0.55, 0.48, mat('#6e4b33'), xl + 0.22, 0.18, 0.35); box(g, 0.02, 0.7, 0.5, mat('#dcecf2', { emissive: '#b9d6e2', emissiveIntensity: 0.5, roughness: 0.1 }), xl + 0.02, 1.15, 0.35); }
  else box(g, 0.04, 0.74, 0.04, '#8c8c86', xl + 0.2, 0, 0.35);
  // shower corner
  const steel = mat('#b9bdc2', { metalness: 0.7, roughness: 0.3 });
  box(g, 0.03, 1.1, 0.03, steel, xl + 0.05, 1.0, zb + 0.4); box(g, 0.2, 0.03, 0.12, steel, xl + 0.14, 2.05, zb + 0.4);
  if (after) {
    const glass = new THREE.Mesh(new THREE.BoxGeometry(0.9, 2.0, 0.015), new THREE.MeshStandardMaterial({ color: '#cfe6ee', transparent: true, opacity: 0.25, roughness: 0.05 })); glass.position.set(xl + 0.45, 1.0, zb + 0.9); g.add(glass);
    box(g, 0.4, 0.45, 0.3, white, W / 2 - 0.4, 1.9, zb + 0.16);
  } else {
    const bk = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.13, 0.3, 18), mat('#3f6fb0')); bk.position.set(xl + 0.4, 0.15, zb + 0.5); bk.castShadow = true; g.add(bk);
  }
  return g;
}
const BUILD = { living, kitchen, bathroom };

// ---------- scene plumbing
function lights(s) {
  s.add(new THREE.AmbientLight('#ffffff', 1.1));
  s.add(new THREE.HemisphereLight('#ffffff', '#b5b0a4', 1.3));
  const d = new THREE.DirectionalLight('#fff4e0', 1.5); d.position.set(3.5, 6, 5); d.castShadow = true; d.shadow.mapSize.set(1024, 1024);
  Object.assign(d.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 0.5, far: 20 }); d.shadow.bias = -0.0005; s.add(d);
}
function rebuild() {
  if (!renderer) return;
  const [W, D, H] = cfg.size.map(Number);
  for (const [s, after] of [[sceneB, false], [sceneA, true]]) {
    s.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } });
    s.clear(); lights(s); s.add(BUILD[cfg.kind](after, W, D, H, cfg.opts));
  }
  controls.target.set(0, H * 0.38, 0); controls.maxDistance = Math.max(W, D) * 3.2; controls.minDistance = 1.2; controls.update(); needs = true;
}
function resetView() { const [W, D, H] = cfg.size.map(Number); const k = Math.max(W, D); camera.position.set(k * 0.75, H * 1.25, k * 1.55); controls.target.set(0, H * 0.38, 0); controls.update(); needs = true; }
function frame() {
  requestAnimationFrame(frame);
  if (!needs || !renderer) return; needs = false;
  const c = renderer.domElement, w = c.clientWidth, h = c.clientHeight;
  if (c.width !== Math.round(w * renderer.getPixelRatio()) || c.height !== Math.round(h * renderer.getPixelRatio())) { renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
  const s = mode === 'before' ? 1 : mode === 'after' ? 0 : split, px = Math.round(w * s);
  renderer.setScissorTest(true);
  renderer.setScissor(0, 0, px, h); renderer.setViewport(0, 0, w, h); if (px > 0) renderer.render(sceneB, camera);
  renderer.setScissor(px, 0, w - px, h); if (px < w) renderer.render(sceneA, camera);
  renderer.setScissorTest(false);
}

// ---------- UI
const sw = (list, key, cur) => list.map(([n, c]) => `<button class="sw${cur === c ? ' on' : ''}" data-opt="${key}" data-val="${c}" title="${n}" aria-label="${n}" aria-pressed="${cur === c}" style="--c:${c || 'transparent'}">${c ? '' : '×'}</button>`).join('');
function ui() {
  const o = cfg.opts, k = cfg.kind;
  const groups = k === 'living'
    ? `<div class="vg"><span>Wall shade</span><div class="sws">${sw(SHADES, 'wall', o.wall)}</div></div>
       <div class="vg"><span>Accent wall</span><div class="sws">${sw(ACCENTS, 'accent', o.accent)}</div></div>
       <div class="vg"><span>Finish</span><div class="seg"><button data-opt="finish" data-val="matt" aria-pressed="${o.finish === 'matt'}">Matt</button><button data-opt="finish" data-val="sheen" aria-pressed="${o.finish === 'sheen'}">Soft sheen</button></div></div>`
    : k === 'kitchen'
      ? `<div class="vg"><span>Cabinets</span><div class="sws">${sw(CABINETS, 'cabinet', o.cabinet)}</div></div>
         <div class="vg"><span>Countertop</span><div class="sws">${sw(COUNTERS, 'counter', o.counter)}</div></div>
         <div class="vg"><span>Wall shade</span><div class="sws">${sw(SHADES, 'wall', o.wall)}</div></div>`
      : `<div class="vg"><span>Wall tiles</span><div class="sws">${sw(WTILES, 'wtile', o.wtile)}</div></div>
         <div class="vg"><span>Floor tiles</span><div class="sws">${sw(FTILES, 'ftile', o.ftile)}</div></div>`;
  $('.vctl').innerHTML = `
    <div class="vg"><span>Room</span><select data-kind>${Object.entries(KINDS).map(([id, v]) => `<option value="${id}" ${id === k ? 'selected' : ''}>${v.label}</option>`).join('')}</select></div>
    ${groups}
    <div class="vg edit-only"><span>Room size in metres</span><div class="dims">
      <label>Width <input class="s" data-dim="0" value="${cfg.size[0]}"></label><label>Depth <input class="s" data-dim="1" value="${cfg.size[1]}"></label><label>Height <input class="s" data-dim="2" value="${cfg.size[2]}"></label></div></div>`;
  host.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === mode));
  $('.vsplit').style.display = mode === 'compare' ? '' : 'none'; $('.vsplit').style.left = split * 100 + '%';
  $('.vtag.b').style.display = mode === 'after' ? 'none' : ''; $('.vtag.a').style.display = mode === 'before' ? 'none' : '';
}
function persist() { if (window.HPP) window.HPP.saveViz(cfg); }
function load() {
  const p = window.HPP && window.HPP.current(); if (!p) return;
  if (p.id === projectId && cfg) return; projectId = p.id;
  const kind = (p.viz && p.viz.kind) || TPL_KIND[p.tpl] || 'living';
  cfg = { kind, size: (p.viz && p.viz.size) || [...KINDS[kind].size], opts: Object.assign({}, KINDS[kind].opts, p.viz && p.viz.opts) };
  ui(); rebuild(); resetView();
}

host.innerHTML = `
  <h2>See it in 3D, before and after</h2>
  <p class="muted">Drag the middle line to compare. Drag the room to turn it, scroll or pinch to zoom.</p>
  <div class="vbar">
    <div class="seg"><button data-mode="before">Before</button><button data-mode="compare">Compare</button><button data-mode="after">After</button></div>
    <span class="grow"></span>
    <button class="ghost" data-reset>Reset view</button><button class="ghost" data-shot>Save image</button>
  </div>
  <div class="vstage"><canvas aria-label="3D preview of the room, before and after"></canvas>
    <div class="vsplit" role="slider" tabindex="0" aria-label="Before and after divider" aria-valuemin="0" aria-valuemax="100"><i></i></div>
    <span class="vtag b">Before</span><span class="vtag a">After</span></div>
  <div class="vctl"></div>
  <p class="muted small">This is an illustrative model of a typical room at the size you set, to show colours and layout. It is not a survey of the actual house.</p>`;

try {
  const canvas = $('canvas');
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setClearColor('#e9e6df'); renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping;
  camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 60);
  controls = new OrbitControls(camera, canvas); controls.enablePan = false; controls.maxPolarAngle = Math.PI / 2.05; controls.addEventListener('change', () => { needs = true; });
  sceneB = new THREE.Scene(); sceneA = new THREE.Scene();
  new ResizeObserver(() => { needs = true; }).observe(canvas);
  load(); frame();
} catch (e) {
  renderer = null; $('.vstage').innerHTML = '<div class="vfail">The 3D preview needs WebGL, which this browser has switched off. The rest of the planner works as usual.</div>';
}

// divider drag and keys
const stage = $('.vstage'), bar = $('.vsplit');
if (bar) {
  const move = e => { const r = stage.getBoundingClientRect(); split = Math.min(0.98, Math.max(0.02, (e.clientX - r.left) / r.width)); bar.style.left = split * 100 + '%'; needs = true; };
  bar.addEventListener('pointerdown', e => { bar.setPointerCapture(e.pointerId); e.preventDefault(); bar.onpointermove = move; });
  bar.addEventListener('pointerup', e => { bar.onpointermove = null; });
  bar.addEventListener('keydown', e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { split = Math.min(0.98, Math.max(0.02, split + (e.key === 'ArrowLeft' ? -0.05 : 0.05))); bar.style.left = split * 100 + '%'; needs = true; e.preventDefault(); } });
}
host.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || !cfg) return;
  if (b.dataset.mode) { mode = b.dataset.mode; ui(); needs = true; }
  else if (b.dataset.opt) { cfg.opts[b.dataset.opt] = b.dataset.val; persist(); ui(); rebuild(); if (mode === 'before') { mode = 'compare'; ui(); } }
  else if ('reset' in b.dataset) resetView();
  else if ('shot' in b.dataset && renderer) { needs = true; requestAnimationFrame(() => requestAnimationFrame(() => { const a = document.createElement('a'); a.href = renderer.domElement.toDataURL('image/png'); a.download = 'room-preview.png'; a.click(); })); }
});
host.addEventListener('change', e => {
  const t = e.target; if (!cfg) return;
  if ('kind' in t.dataset) { cfg = { kind: t.value, size: [...KINDS[t.value].size], opts: Object.assign({}, KINDS[t.value].opts) }; persist(); ui(); rebuild(); resetView(); }
  if ('dim' in t.dataset) { const v = Math.min(12, Math.max(1.2, parseFloat(t.value) || KINDS[cfg.kind].size[+t.dataset.dim])); cfg.size[+t.dataset.dim] = v; t.value = v; persist(); rebuild(); resetView(); }
});
document.addEventListener('hpp:project', load);
