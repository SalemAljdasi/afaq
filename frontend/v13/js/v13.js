/* Afaq v13: WebGL stage + Lenis/GSAP choreography + chapter rail.
   Identity locked to v10 purple/cyan/orange. Transform/opacity only. */
import * as THREE from './vendor/three.module.min.js';

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const chapters = ['idea','brands','services','packages','store','contact'];
const chapterHue = {idea:0xa78bfa,brands:0x7dd3fc,services:0x8b5cf6,packages:0xfdba74,store:0xfb923c,contact:0x7dd3fc};
let targetAccent = new THREE.Color(chapterHue.idea);

/* ---------- chapter rail + accent ---------- */
const railLinks = document.querySelectorAll('.v13-rail a');
const io = new IntersectionObserver(es => {
  es.forEach(e => { if (e.isIntersecting) {
    document.body.dataset.chapter = e.target.id;
    targetAccent.set(chapterHue[e.target.id] || chapterHue.idea);
    railLinks.forEach(a => a.classList.toggle('active', a.dataset.rail === e.target.id));
  }});
}, {rootMargin:'-40% 0px -50% 0px'});
chapters.forEach(id => { const el = document.getElementById(id); if (el) io.observe(el); });

/* ---------- Lenis + GSAP ---------- */
if (!reduced && window.Lenis && window.gsap) {
  const lenis = new Lenis({ duration: 1.05, smoothWheel: true });
  lenis.on('scroll', () => window.ScrollTrigger && ScrollTrigger.update());
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  document.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener('click', ev => {
    const id = a.getAttribute('href'); if (id.length < 2 || id === '#admin') return;
    const el = document.querySelector(id); if (!el) return;
    ev.preventDefault(); lenis.scrollTo(el, {offset:-84, duration:1.1});
    history.replaceState(null,'',id);
  }));
}
if (!reduced && window.gsap && window.ScrollTrigger) {
  gsap.registerPlugin(ScrollTrigger);
  gsap.from('.hero-copy > *', {y:26, opacity:0, duration:.65, stagger:.07, ease:'power3.out', delay:.1, clearProps:'opacity,transform'});
  gsap.from('.hero-visual-chip', {y:18, opacity:0, duration:.6, stagger:.09, ease:'power3.out', delay:.45});
  gsap.to('.v13-ghost', {xPercent:-6, ease:'none',
    scrollTrigger:{trigger:'.hero', start:'top top', end:'bottom top', scrub:true}});
  gsap.utils.toArray('.brand-card,.idea-card').forEach((card,i) => {
    gsap.from(card, {y:24, opacity:0, duration:.6, delay:(i%3)*.07, ease:'power3.out',
      scrollTrigger:{trigger:card, start:'top 88%', once:true}});
  });
}

/* ---------- WebGL stage ---------- */
const canvas = document.getElementById('v13Stage');
window.__v13 = {glReady:false};
if (canvas && !reduced) {
  try {
    const renderer = new THREE.WebGLRenderer({canvas, antialias:true, alpha:true});
    renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 700 ? 1.5 : 2));
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, 1, .1, 100); camera.position.set(0,0,9);
    const group = new THREE.Group(); scene.add(group);
    const orbMat = new THREE.MeshPhysicalMaterial({color:0x8b5cf6, metalness:.25, roughness:.12,
      clearcoat:1, clearcoatRoughness:.08, iridescence:.65, iridescenceIOR:1.3});
    const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(1.55, 5), orbMat); group.add(orb);
    const core = new THREE.Mesh(new THREE.IcosahedronGeometry(1.72, 1),
      new THREE.MeshBasicMaterial({color:0x7dd3fc, wireframe:true, transparent:true, opacity:.22}));
    group.add(core);
    const ringCols = [0xa78bfa, 0x7dd3fc, 0xfb923c];
    const rings = ringCols.map((c,i) => {
      const r = new THREE.Mesh(new THREE.TorusGeometry(2.25 + i*.34, .022, 12, 180),
        new THREE.MeshStandardMaterial({color:c, metalness:.9, roughness:.2, emissive:c, emissiveIntensity:.35}));
      r.rotation.set(Math.PI/2.4 + i*.5, i*.7, i*.4); group.add(r); return r;
    });
    const shardGeo = new THREE.TetrahedronGeometry(.13);
    const shards = new THREE.InstancedMesh(shardGeo,
      new THREE.MeshStandardMaterial({color:0xfdba74, metalness:.85, roughness:.25, emissive:0xfb923c, emissiveIntensity:.25}), 42);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    for (let i=0;i<42;i++){ const a=Math.random()*Math.PI*2, rad=2.6+Math.random()*1.5;
      e.set(Math.random()*3,Math.random()*3,Math.random()*3); q.setFromEuler(e);
      m.compose(new THREE.Vector3(Math.cos(a)*rad,(Math.random()-.5)*3.4,Math.sin(a)*rad*.5), q,
        new THREE.Vector3(1,1,1).multiplyScalar(.6+Math.random()));
      shards.setMatrixAt(i,m); }
    group.add(shards);
    const pGeo = new THREE.BufferGeometry(), N = innerWidth < 700 ? 260 : 520, pos = new Float32Array(N*3);
    for (let i=0;i<N;i++){ pos[i*3]=(Math.random()-.5)*15; pos[i*3+1]=(Math.random()-.5)*8; pos[i*3+2]=(Math.random()-.5)*5; }
    pGeo.setAttribute('position', new THREE.BufferAttribute(pos,3));
    const points = new THREE.Points(pGeo, new THREE.PointsMaterial({color:0xa78bfa,size:.035,transparent:true,opacity:.75}));
    scene.add(points);
    scene.add(new THREE.AmbientLight(0xffffff,.55));
    const key = new THREE.PointLight(0xa78bfa, 60); key.position.set(4,3,5); scene.add(key);
    const rim = new THREE.PointLight(0xfb923c, 34); rim.position.set(-5,-2,3); scene.add(rim);
    const fill = new THREE.PointLight(0x7dd3fc, 26); fill.position.set(-3,4,4); scene.add(fill);

    let px=0, py=0, tx=0, ty=0, visible=true;
    addEventListener('pointermove', ev => { tx=(ev.clientX/innerWidth-.5)*2; ty=(ev.clientY/innerHeight-.5)*2; }, {passive:true});
    new IntersectionObserver(es => es.forEach(x => visible = x.isIntersecting)).observe(canvas);
    function resize(){ const w=canvas.clientWidth,h=canvas.clientHeight;
      renderer.setSize(w,h,false); camera.aspect=w/h; camera.updateProjectionMatrix();
      group.position.x = w > 900 ? -3.15 : 0; group.position.y = w > 900 ? .05 : 2.35;
      const s = w > 900 ? .6 : .42; group.scale.set(s,s,s); }
    resize(); addEventListener('resize', resize);
    const clock = new THREE.Clock(); let frames=0;
    (function loop(){ requestAnimationFrame(loop); if (!visible) return;
      const t = clock.getElapsedTime(); px += (tx-px)*.045; py += (ty-py)*.045;
      const sp = Math.min(scrollY / Math.max(innerHeight,1), 1);
      orb.rotation.y = t*.22 + px*.5; orb.rotation.x = py*.35 + sp*.8;
      core.rotation.y = -t*.14; core.rotation.z = t*.06;
      rings.forEach((r,i)=>{ r.rotation.z = t*(.12+i*.05); r.rotation.x += .0016*(i+1); });
      shards.rotation.y = t*.09; points.rotation.y = t*.02;
      group.position.y += ((innerWidth>900?.05:2.35) + Math.sin(t*.8)*.12 + sp*1.4 - group.position.y)*.06;
      camera.position.x = px*.55; camera.position.y = -py*.4; camera.lookAt(0,0,0);
      orbMat.color.lerp(targetAccent, .03); key.color.lerp(targetAccent, .03);
      renderer.render(scene,camera);
      if (++frames === 3) window.__v13.glReady = true;
    })();
  } catch(err) { window.__v13.error = String(err); }
}
