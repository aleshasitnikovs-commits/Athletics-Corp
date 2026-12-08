// Общий WebGL-рендерер каталога. Сцена загружается при выборе направления.
// В витрине и на мобильном кадр живёт внутри блока и прокручивается вместе с ним.
// На широком экране подробности используют общий холст. Модели вне экрана не обновляются.
import * as THREE from 'three';
import { SVGLoader } from '../_assets/vendor/three/loaders/SVGLoader.js';
import { createSpinePoints } from '../_assets/3d/spine-page.js?v=20261130-1';
import { init as initHuman, loadHumanAssets } from '../_assets/3d/human-points.js?v=20261208-1';
import { catalogWinterDetail, isWinter } from './catalog-winter.js?v=1';
import { clone as cloneSkeleton } from '../_assets/vendor/three/utils/SkeletonUtils.js';
import { featureScenes, setDecorationTheme } from './catalog-choreography.js?v=20261130-2';
import { catalogPose, neutralGaze } from './catalog-poses.js?v=20261122';
import { createMasterclassPoints } from '../_assets/3d/masterclass-points.js?v=20261208-1';
import { NOTEBOOK_PAGES, PENCIL_TIP, palmFrame, constrainWriting } from '../_assets/3d/coach-writing.js?v=20261112-6';

const STAT_TURN = 12;                 // с на оборот логотипа
const SPINE_TURN = 20;                // с на оборот позвоночника (как на странице анализа)
const THEME_T = 0.6;                  // с, переход темы
const DARK = [10 / 255, 10 / 255, 8 / 255], LIGHT = [242 / 255, 240 / 255, 235 / 255], PAPER = [1, 1, 1];
const WINTER_STAGE = [24 / 255, 39 / 255, 69 / 255];
const LOGO_DARK = new THREE.Color('#F2F0EB'), LOGO_LIGHT = new THREE.Color('#2B2A26');   // белый / графит (СТАТЬ-черный.svg)

const root = document.documentElement;
const asset = path => new URL('../_assets/' + path, import.meta.url).href;
const phone = () => innerWidth < 860;
const stageSurfaces = matchMedia('(max-width: 860px), (pointer: coarse)');
// Без WebGL или при ошибке сцены: Lenis крутится сам, у областей - статичные картинки
function lenisAlone() {
  const l = window.__lenis; if (!l || lenisAlone.on) return; lenisAlone.on = true;
  (function raf(t) { l.raf(t); requestAnimationFrame(raf); })(performance.now());
}
export function startCatalogScenes() {
  if (root.classList.contains('no-webgl')) return;
  const canvas = document.getElementById('scene');
  if (!canvas) return;
  try {
    window.__scene = createProductScenes({ canvas });
  } catch (error) {
    root.classList.add('no-webgl');
    canvas.style.display = 'none';
    console.warn('produkty: 3D выключено, показаны картинки', error);
    lenisAlone();
  }
}

export function createProductScenes({
  canvas, context, scope = document, embedded = false, enabled = () => true,
  light = () => root.dataset.theme === 'stat',
}) {
  const reduce = !embedded && root.classList.contains('reduce');
  const allStages = () => scope.querySelectorAll('.stage[data-obj]');
  const mobile = stageSurfaces.matches;
  const game = document.getElementById('dank-game');
  const renderer = new THREE.WebGLRenderer({ canvas, context, antialias: !mobile, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  camera.position.set(0, 0, 5);
  const HALF = Math.tan(THREE.MathUtils.degToRad(15)) * 5;   // половина высоты кадра в плоскости z=0
  // свет только для логотипа (у точек свой, в шейдере): мягкий общий + ключ спереди сверху справа
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8880, 2.1));
  const key = new THREE.DirectionalLight(0xffffff, 2.0); key.position.set(1.2, 1.6, 3); scene.add(key);

  let W = 0, H = 0, bufferW = 0, bufferH = 0, bufferDpr = 0, local = false;
  const objs = [];
  const bg = new THREE.Vector3(...DARK);
  const lightInk = { value: 0 };

  // -------------------------------------------------------------- общее: область, вращение рукой
  // Объект в области: центр области -> точка плоскости z=0; возвращает размер области в мировых единицах.
  function place(group, el) {
    const r = el.getBoundingClientRect();
    const viewport = local ? window.visualViewport : null;
    const top = viewport?.offsetTop ?? 0;
    const bottom = top + (viewport?.height ?? innerHeight);
    const px = H / (2 * HALF);
    if (local) group.position.set(0, 0, 0);
    else group.position.set((r.left + r.width / 2 - W / 2) / px, (H / 2 - r.top - r.height / 2) / px, 0);
    return { w: r.width / px, h: r.height / px, px, r, vis: r.bottom > top && r.top < bottom && r.width > 0 && r.height > 0 };
  }
  // поворот мышью или пальцем: по горизонтали - вокруг вертикали (с инерцией), по вертикали - наклон,
  // который после отпускания возвращается к нулю
  function spin(el) {
    const s = { rot: 0, vx: 0, tilt: 0, drag: false, x: 0, y: 0, id: null, touch: false };
    if (reduce) return s;
    el.addEventListener('pointerdown', (e) => {
      if (!e.isPrimary || s.id !== null) return;
      s.id = e.pointerId; s.x = e.clientX; s.y = e.clientY; s.vx = 0;
      s.touch = e.pointerType === 'touch';
      s.drag = !s.touch;
      if (s.drag) el.setPointerCapture(e.pointerId);
    });
    el.addEventListener('pointermove', (e) => {
      if (e.pointerId !== s.id) return;
      if (s.touch && !s.drag) {
        const dx = Math.abs(e.clientX - s.x), dy = Math.abs(e.clientY - s.y);
        if (Math.max(dx, dy) < 8) return;
        if (dx <= 1.25 * dy) { s.id = null; return; }
        s.drag = true;
        el.setPointerCapture(e.pointerId);
      }
      s.vx = (e.clientX - s.x) * 0.012; s.rot += s.vx;
      if (!s.touch) s.tilt = Math.max(-0.5, Math.min(0.5, s.tilt + (e.clientY - s.y) * 0.005));
      s.x = e.clientX; s.y = e.clientY;
    });
    const up = (e) => { if (s.id === e.pointerId) { s.drag = false; s.id = null; } };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('lostpointercapture', up);
    return s;
  }
  function spinStep(s, dt, turn) {
    if (reduce || s.drag) return;
    if (Math.abs(s.vx) > 0.0005) { s.vx *= Math.pow(0.93, dt * 60); s.rot += s.vx; }
    s.rot += (2 * Math.PI / turn) * dt;
    s.tilt += (0 - s.tilt) * Math.min(1, dt * 2.5);
  }
  const stage = (k) => scope.querySelector(`.stage[data-obj="${k}"]`);
  // объект не загрузился - его область показывает статичную картинку, остальные работают
  const fallback = (k) => (e) => { const el = stage(k); if (el) el.classList.add('fallback'); console.warn('produkty: объект ' + k + ' не загрузился, показана картинка', e); };

  // -------------------------------------------------------------- позвоночник
  async function addSpine() {
    const el = stage('spine'); if (!el) return;
    const sp = await createSpinePoints(asset('3d/'));
    const tilt = new THREE.Group(); tilt.add(sp.points);
    const g = new THREE.Group(); g.add(tilt); scene.add(g);
    const seasonal = catalogWinterDetail(tilt, 'spine', [.55,.57,0]);
    const s = spin(el); s.rot = 0.6;
    objs.push({
      k: 'spine', el, g,
      quality(dpr) {
        sp.mat.uniforms.uDpr.value = dpr;
        sp.mat.uniforms.uSize.value.set(...(phone() ? [1.2, 2.0] : [1.1, 1.8]));
        sp.geo.setDrawRange(0, Math.min(sp.N, phone() ? 12000 : 30000));
      },
      frame(dt, a) {
        seasonal();
        spinStep(s, dt, SPINE_TURN);
        g.rotation.y = s.rot; tilt.rotation.x = s.tilt;
        g.scale.setScalar(a.h * 0.86 / 2);                  // модель от -1 до 1 по высоте
        sp.mat.uniforms.uBg.value.copy(bg);
        sp.mat.uniforms.uLight.value = lightInk.value;
      },
    });
  }

  // -------------------------------------------------------------- фигуры
  const humanAssets = new Map();
  let runClip;
  async function loadCharacter(opt) {
    const model = ['coach_notes', 'chest_open'].includes(opt.clip) ? 'products-specialists' : 'human';
    if (!humanAssets.has(model)) {
      humanAssets.set(model, loadHumanAssets(asset('3d/' + model + '.glb'), asset('3d/human-samples-25k.bin')));
    }
    const [gltf, samples] = await humanAssets.get(model);
    const animations = gltf.animations.slice();
    if (opt.clip === 'catalog_run') {
      runClip ??= fetch(asset('3d/catalog-run.json?v=ual1')).then(async response => {
        if (!response.ok) throw new Error('catalog-run: HTTP ' + response.status);
        const { times, rotations, hips } = await response.json();
        const tracks = Object.entries(rotations).map(([name, values]) =>
          new THREE.QuaternionKeyframeTrack(name + '.quaternion', times, values));
        tracks.push(new THREE.VectorKeyframeTrack('mixamorigHips.position', times, hips));
        return new THREE.AnimationClip('catalog_run', -1, tracks);
      });
      animations.push(await runClip);
    }
    return [{ ...gltf, scene: cloneSkeleton(gltf.scene), animations }, samples];
  }
  // Фигура высотой 1 (S = 1 / рост), стопы на y = 0; x, z, yaw - в росте фигуры.
  async function human(parent, opt) {
    const inst = await initHuman({
      renderer, scene: parent, mobile, preset: 'зерно-8k',
      n: opt.n ?? (mobile ? 4.2 : 5.3), refDist: opt.portrait ? 5.1 : 4.65,
      portrait: opt.portrait, assets: loadCharacter(opt), seasonalHat: isWinter,
    });
    const bones = new Map(inst.mesh.skeleton.bones.map(b => [b.name.replace(/^mixamorig:?/, ''), b]));
    const gaze = opt.portrait || opt.gaze || !opt.clip ? neutralGaze(bones) : null;
    const still = opt.still ?? !opt.clip;
    inst.actions.idle.time = opt.t0 || 0;
    inst.mixer.update(0); inst.model.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(inst.mesh);
    let foot = inst.floors.idle;
    const S = (opt.scale || 1) / Math.max(0.01, box.max.y - foot);
    // свой клип (chest_open, coach_notes): играет он один; пол - нижняя точка тела в его первом кадре
    // (ноги в этих клипах неподвижны, см. build_human.py, раздел 6b)
    if (opt.clip && inst.actions[opt.clip]) {
      for (const a of Object.values(inst.actions)) a.stop();
      const a = inst.actions[opt.clip]; a.play(); a.setEffectiveWeight(1); a.time = opt.t0 || 0;
      (window.__clips = window.__clips || {})[opt.clip] = a;           // для автотестов
      inst.mixer.update(0); inst.model.updateMatrixWorld(true);
      inst.mesh.boundingBox = null;
      if (opt.clip !== 'catalog_run') foot = new THREE.Box3().setFromObject(inst.mesh).min.y;
    }
    foot -= (opt.elevation || 0) / S;
    const [p0, ...more] = opt.at;
    inst.setTransform(S, foot, p0[0], p0[1], Math.cos(p0[2]), Math.sin(p0[2]));
    const placement = new THREE.Matrix4().compose(new THREE.Vector3(p0[0], -foot * S, p0[1]), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), p0[2]), new THREE.Vector3(S, S, S));
    const props = opt.props ? opt.props.map((k) => handProp(k, inst, parent)) : [];
    const writing = opt.clip === 'coach_notes' && props.length
      ? constrainWriting(inst.model, props[0].palm, props[1].palm, props[1].mount) : null;
    // копии: те же точки и тело, своя матрица
    const copies = more.map(([x, z, yaw]) => {
      const pl = new THREE.Matrix4().compose(new THREE.Vector3(x, -foot * S, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw), new THREE.Vector3(S, S, S));
      const pts = new THREE.Points(inst.points.geometry, inst.points.material);
      const occ = new THREE.Mesh(inst.occ.geometry, inst.occ.material);
      for (const [o, src] of [[pts, inst.points], [occ, inst.occ]]) { o.frustumCulled = false; o.matrixAutoUpdate = false; o.renderOrder = src.renderOrder; parent.add(o); }
      return { pl, pts, occ };
    });
    if (!opt.clip) {
      inst.actions.idle.play();
      inst.actions.idle.time = opt.t0 || 0;
      inst.mixer.update(0);
      inst.model.updateMatrixWorld(true);
    }
    const pose = catalogPose(opt.pose,bones);
    if (opt.portrait) inst.points.material.uniforms.uKey.value.set(.12,.38,.92).normalize();
    inst.setProgress({ sizeK: opt.portrait ? .98 : .92 });
    let [aimX, aimY] = opt.gaze || [0,0];
    let on = true;
    return {
      inst,
      aim(x, y) { aimX = x; aimY = y; },
      bone(name, out) { return bones.get(name).getWorldPosition(out).applyMatrix4(placement); },
      dpr() { inst.setQuality({ n: inst.n }); for (const pr of props) pr.dpr(); },
      frame(dt, vis, t = 0) {
        if (!vis) { if (on) { inst.pause(); for (const c of copies) c.pts.visible = c.occ.visible = false; for (const pr of props) pr.pts.visible = false; on = false; } return; }
        if (!on) { inst.resume(); on = true; }
        writing?.restore();
        if (!reduce && !still) inst.mixer.update(dt * (opt.speed || 1));
        pose?.(t);
        gaze?.(aimX,aimY);
        inst.model.updateMatrixWorld(true);
        writing?.apply(inst.actions.coach_notes.time);
        inst.update();
        inst.occ.material.uniforms.uColor.value.copy(bg);
        inst.points.material.uniforms.uLight.value = lightInk.value;
        for (const pr of props) pr.update(placement);
        for (const c of copies) {
          c.pts.matrix.multiplyMatrices(c.pl, inst.mesh.matrixWorld); c.pts.matrixWorldNeedsUpdate = true;
          c.occ.matrix.copy(c.pts.matrix); c.occ.matrixWorldNeedsUpdate = true;
          c.pts.visible = inst.points.visible; c.occ.visible = inst.occ.visible;
        }
      },
    };
  }
  // -------------------------------------------------------------- блокнот и ручка тренера
  // Точки на поверхности предмета, вид как у человека («зерно-8k»: свет в осях камеры, цвет #F2F0EB).
  // Предмет держится в рамке ладони, которую каждый кадр строим по суставам кисти (кисть, основания
  // среднего, указательного и мизинца, большой палец): не зависит от осей костей в экспорте.
  // Рамка: y - вдоль кисти к пальцам, x - поперёк (к указательному), z - нормаль ладони (в сторону ладони).
  const PROP_KEY = new THREE.Vector3(0.62, 0.38, 0.68).normalize();
  const propMat = ({ tone = 1, size = 1, brass = false } = {}) => new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    uniforms: {
      uDpr: { value: renderer.getPixelRatio() }, uKey: { value: PROP_KEY },
      uTone: { value: tone }, uSize: { value: size }, uLight: lightInk,
      uPaperTint: { value: new THREE.Color(brass ? '#84551d' : '#302d27') },
      uTint: { value: brass ? new THREE.Color('#DDA74F') : new THREE.Vector3(0.888, 0.871, 0.831) },
    },
    vertexShader: `uniform float uDpr, uTone, uSize; uniform vec3 uKey, uTint; out vec3 vColor;
      float hash(float n){ return fract(sin(n * 12.9898 + 78.233) * 43758.5453); }
      void main(){
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vec3 N = normalize(normalMatrix * normal), V = normalize(-mv.xyz);
        if (dot(N, V) < 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; vColor = vec3(0.0); return; }
        gl_Position = projectionMatrix * mv;
        float id = float(gl_VertexID);
        gl_PointSize = clamp(mix(1.1, 1.8, hash(id + 17.0)) * uSize * 5.0 / max(-mv.z, 0.05), 0.8, 2.4) * uDpr;
        float L = 1.25 * max(dot(N, uKey), 0.0) + 0.34 * (0.5 + 0.5 * N.y);
        L = (1.0 - exp(-2.6 * L)) / (1.0 - exp(-2.6));
        // бумага и пластик светлее кожи-точек: страница смотрит вверх, ключ в осях камеры её почти не берёт
        vColor = uTint * clamp(L, 0.62, 1.0) * uTone;
      }`,
    fragmentShader: `in vec3 vColor; layout(location = 0) out vec4 outColor;
      uniform float uLight; uniform vec3 uPaperTint;
      vec3 toSRGB(vec3 c){ return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
      void main(){ vec2 q = gl_PointCoord - 0.5; if (dot(q, q) > 0.25) discard; vec3 ink = toSRGB(vColor);
        vec3 paperInk = mix(vec3(.70,.68,.63), toSRGB(uPaperTint), max(ink.r,max(ink.g,ink.b)));
        outColor = vec4(mix(ink,paperInk,uLight), 1.0); }`,
    depthTest: true, depthWrite: true,
  });
  // точки на коробке w x h x d (м) с центром c и поворотом q в рамке ладони; dens - точек на м²
  function boxPoints(out, w, h, d, c, q, dens) {
    const faces = [[[1, 0, 0], h, d], [[-1, 0, 0], h, d], [[0, 1, 0], w, d], [[0, -1, 0], w, d], [[0, 0, 1], w, h], [[0, 0, -1], w, h]];
    for (const [n, a, b] of faces) {
      const cnt = Math.max(4, Math.round(a * b * dens)), nv = new THREE.Vector3(...n);
      for (let i = 0; i < cnt; i++) {
        const u = Math.random() - 0.5, v = Math.random() - 0.5;
        const p = n[0] ? new THREE.Vector3(n[0] * w / 2, u * h, v * d)
          : n[1] ? new THREE.Vector3(u * w, n[1] * h / 2, v * d) : new THREE.Vector3(u * w, v * h, n[2] * d / 2);
        out.push(p.applyQuaternion(q).add(c), nv.clone().applyQuaternion(q));
      }
    }
  }
  function pencilPoints(out, dens) {
    const radius = 0.0045, shoulder = PENCIL_TIP - 0.018;
    for (const [start, end, endRadius] of [[-PENCIL_TIP, shoulder, radius], [shoulder, PENCIL_TIP, 0]]) {
      const count = Math.round(Math.PI * (radius + endRadius) * (end - start) * dens);
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * 2 * Math.PI, t = Math.random();
        const c = Math.cos(angle), s = Math.sin(angle), r = THREE.MathUtils.lerp(radius, endRadius, t);
        out.push(new THREE.Vector3(c * r, THREE.MathUtils.lerp(start, end, t), s * r),
          new THREE.Vector3(c, (radius - endRadius) / (end - start), s).normalize());
      }
    }
    out.push(new THREE.Vector3(0, PENCIL_TIP, 0), new THREE.Vector3(0, 1, 0));
  }
  function handProp(kind, inst, parent) {
    const palm = palmFrame(inst.model, kind === 'notebook' ? 'Left' : 'Right');
    const arr = [], DENS = 24000;
    if (kind === 'notebook') {
      for (const { width, height, thickness, center, rotation } of NOTEBOOK_PAGES)
        boxPoints(arr, width, height, thickness, center, rotation, DENS);
    } else {
      pencilPoints(arr, DENS * 1.6);
    }
    const n = arr.length / 2, pos = new Float32Array(n * 3), nrm = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { arr[2 * i].toArray(pos, 3 * i); arr[2 * i + 1].toArray(nrm, 3 * i); }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
    const mat = kind === 'pen' ? propMat({ tone: 0.76 }) : propMat();
    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false; pts.matrixAutoUpdate = false; pts.renderOrder = (inst.points.renderOrder || 6) + 1;
    parent.add(pts);
    (window.__props = window.__props || []).push({ kind, pts });   // для автотестов
    const mount = new THREE.Matrix4();
    // Карандаш в рамке ладони: центр у основания указательного пальца.
    if (kind === 'pen') mount.compose(new THREE.Vector3(0.015, 0.05, 0.03),
      new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(-0.25, 0.55, 0.8).normalize()), new THREE.Vector3(1, 1, 1));
    return {
      pts, palm, mount,
      dpr() { mat.uniforms.uDpr.value = renderer.getPixelRatio(); },
      update(placement) {
        pts.matrix.multiplyMatrices(placement, palm()).multiply(mount);
        pts.matrixWorldNeedsUpdate = true; pts.visible = inst.points.visible;
      },
    };
  }
  // группа фигур: g - в центре области, inner - стопы на полу, наклон камеры сверху
  async function addFigures(k, figs, fit, tiltX, decorate, centerY = .5, draggable = true) {
    const el = stage(k); if (!el) return;
    const g = new THREE.Group(), inner = new THREE.Group(); g.visible = false; g.add(inner); scene.add(g);
    inner.rotation.x = tiltX;
    const hs = await Promise.all(figs.map(f => human(inner, f)));
    const motion = decorate?.(inner, hs, el);
    const seasonal = catalogWinterDetail(inner, k, k === 'ai' ? [.22,.98,0] : undefined);
    const after = typeof motion === 'function' ? motion : motion?.after;
    const s = draggable ? spin(el) : { rot: 0, tilt: 0, drag: false };
    let t = 0, paperDecor;
    objs.push({
      k, el, g,
      quality() { for (const h of hs) h.dpr(); },
      frame(dt, a) {
        if (!reduce && !s.drag) { s.rot *= Math.pow(0.1, dt); s.vx = 0; }  // повёрнутые рукой фигуры возвращаются
        inner.rotation.y = s.rot; inner.rotation.x = tiltX + s.tilt * 0.5;
        if (!s.drag) s.tilt += (0 - s.tilt) * Math.min(1, dt * 2.5);
        g.scale.setScalar(fit(a)); inner.position.y = -centerY;
        const usePaper = lightInk.value > .5;
        if (decorate && paperDecor !== usePaper) {
          paperDecor = usePaper;
          setDecorationTheme(inner, usePaper);
        }
        t += dt;
        seasonal(reduce ? 0 : t);
        motion?.before?.(t, dt);
        for (const h of hs) h.frame(dt, a.vis, t);
        after?.(t);
      },
      hide() { for (const h of hs) h.frame(0, false); },
    });
  }
  const D = Math.PI / 180;
  // две фигуры: левая почти анфас, правая повёрнута к левой
  // работа со специалистом: тренер слева, вполоборота к клиенту и к камере, coach_notes с блокнотом и
  // ручкой; клиент справа, на три четверти лицом к тренеру, упражнение chest_open. Руки клиента в
  // раскрытии (полуразмах ~0,45 роста) до тренера не доходят: зазор ~0,5 роста.
  const addDuo = () => addFigures('duo', [
    { clip: 'coach_notes', props: ['notebook', 'pen'], at: [[-0.50, -0.18, 50 * D]] },
    { clip: 'chest_open', at: [[0.48, 0.05, -40 * D]] },
  ], (a) => Math.min(a.h * 0.72, a.w / 2.0), 0.02);
  function addFeature(k) {
    const feature = featureScenes[k];
    return addFigures(k, feature.figures,
      a => Math.min(a.h * .86 / (feature.height || 1), a.w * .90 / feature.width),
      feature.tilt || .035, feature.decorate, feature.centerY, k !== 'ai');
  }

  async function addClass() {
    // Новый ключ не даёт старому скрипту рисовать фигуры поверх статичного кадра.
    const el = stage('masterclass'); if (!el) return;
    const workshop = await createMasterclassPoints({ renderer, mobile, propMat, seasonalHat: isWinter });
    const seasonal = catalogWinterDetail(workshop.group, 'masterclass');
    const g = new THREE.Group();
    g.add(workshop.group); scene.add(g);
    const s = spin(el);
    objs.push({
      k: 'masterclass', el, g,
      quality(dpr) { workshop.setPixelRatio(dpr); },
      frame(dt, a) {
        if (!s.drag) {
          s.rot *= Math.pow(0.1, dt);
          s.tilt *= Math.pow(0.1, dt);
        }
        s.rot = THREE.MathUtils.clamp(s.rot, -0.27, 0.27);
        workshop.group.rotation.set(s.tilt * 0.24, s.rot, 0);
        g.scale.setScalar(Math.min(a.w / 4.64, a.h / 3.32));
        seasonal();
        workshop.frame(reduce ? 0 : dt, bg, lightInk.value);
      },
    });
  }

  // -------------------------------------------------------------- 3D-логотип СТАТЬ
  async function addStat() {
    const el = stage('stat'); if (!el) return;
    const txt = await fetch(asset('img/stat-logo.svg')).then((r) => { if (!r.ok) throw new Error('stat-logo ' + r.status); return r.text(); });
    const shapes = new SVGLoader().parse(txt).paths.flatMap((p) => p.toShapes(true));
    // толщина 48 при высоте знака 313 (единицы SVG), мягкая фаска 7; силуэт не толстеет (bevelOffset)
    const geo = new THREE.ExtrudeGeometry(shapes, { depth: 48, curveSegments: 20, bevelEnabled: true, bevelThickness: 7, bevelSize: 7, bevelOffset: -7, bevelSegments: 6 });
    geo.computeBoundingBox();
    const bb = geo.boundingBox, c = new THREE.Vector3(); bb.getCenter(c); geo.translate(-c.x, -c.y, -c.z);
    const LW = bb.max.x - bb.min.x, LH = bb.max.y - bb.min.y;
    const mat = new THREE.MeshLambertMaterial({ color: LOGO_DARK.clone() });
    const mesh = new THREE.Mesh(geo, mat);
    const tilt = new THREE.Group(); tilt.add(mesh);
    const g = new THREE.Group(); g.add(tilt); scene.add(g);
    const s = spin(el); s.rot = reduce ? 0 : -0.35;
    const seasonal = catalogWinterDetail(tilt, 'stat', [.55,.58,0]);
    objs.push({
      k: 'stat', el, g,
      frame(dt, a, k) {
        seasonal();
        spinStep(s, dt, STAT_TURN);
        g.rotation.y = s.rot; tilt.rotation.x = s.tilt;
        const sc = Math.min(a.w * 0.82 / LW, a.h * 0.5 / LH);
        mesh.scale.set(sc, -sc, sc);                        // SVG: ось y вниз
        mat.color.lerpColors(LOGO_DARK, LOGO_LIGHT, k);
      },
    });
  }

  // -------------------------------------------------------------- размер, кадр
  function sizeOutput(o, dpr) {
    if (!o.output) {
      const view = document.createElement('canvas');
      view.className = 'stage-canvas';
      view.setAttribute('aria-hidden', 'true');
      const ctx = view.getContext('2d');
      if (!ctx) { o.el.classList.add('fallback'); return; }
      o.el.prepend(view);
      o.output = { view, ctx };
    }
    const { view } = o.output;
    const rect = o.el.getBoundingClientRect();
    const width = Math.floor(rect.width * dpr), height = Math.floor(rect.height * dpr);
    if (view.width !== width) view.width = width;
    if (view.height !== height) view.height = height;
  }

  function resize() {
    local = embedded || isWinter() || stageSurfaces.matches || !!scope.querySelector('.catalog-exhibit-stage .stage');
    if (!embedded) root.classList.toggle('products-local', local);
    const rect = canvas.getBoundingClientRect();
    W = rect.width || innerWidth; H = rect.height || innerHeight;
    const dpr = Math.min(devicePixelRatio || 1, local ? 1.25 : 1.5);
    let width = W, height = H;
    if (local) {
      width = height = 1;
      for (const el of allStages()) {
        const r = el.getBoundingClientRect();
        width = Math.max(width, Math.ceil(r.width));
        height = Math.max(height, Math.ceil(r.height));
      }
    }
    if (bufferDpr !== dpr) renderer.setPixelRatio(dpr);
    if (bufferW !== width || bufferH !== height || bufferDpr !== dpr) {
      renderer.setSize(width, height, false);
      bufferW = width; bufferH = height; bufferDpr = dpr;
    }
    if (!local) {
      renderer.setViewport(0, 0, W, H);
      camera.fov = 30; camera.aspect = W / H; camera.updateProjectionMatrix();
    }
    if (local) for (const o of objs) sizeOutput(o, dpr);
    for (const o of objs) if (o.quality) o.quality(dpr);
    dirty = true;
    if (enabled()) loadVisibleStages();
  }

  function drawInStage(o, a, dt, k) {
    const { view, ctx } = o.output;
    if (!view.width || !view.height) return false;
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(a.h / 10));
    camera.aspect = view.width / view.height;
    camera.updateProjectionMatrix();
    o.g.visible = true;
    o.frame(dt, a, k);
    renderer.setViewport(0, 0, view.width / bufferDpr, view.height / bufferDpr);
    renderer.render(scene, camera);
    // WebGL считает строки снизу. Копия живёт внутри блока и движется с ним при свайпе.
    ctx.clearRect(0, 0, view.width, view.height);
    ctx.drawImage(canvas, 0, canvas.height - view.height, view.width, view.height, 0, 0, view.width, view.height);
    o.g.visible = false;
    o.el.classList.remove('fallback');
    return true;
  }
  let last = performance.now(), tk = 0, blank = true, dirty = true, lastY = -1, frames = [], drawn = 0;
  const ease = (x) => x * x * (3 - 2 * x);
  function frame(now) {
    requestAnimationFrame(frame);
    if (!embedded && window.__lenis) window.__lenis.raf(now);
    const dt = Math.min(1 / 30, Math.max(0, (now - last) / 1000)); last = now;
    // тема: 0 - тёмная, 1 - СТАТЬ; та же длительность, что у переменных CSS
    if (game?.open || !enabled()) return;
    const paper = root.dataset.siteTheme === 'light';
    const target = paper || light() ? 1 : 0;
    const was = tk;
    tk = reduce || embedded ? target : target > tk ? Math.min(target, tk + dt / THEME_T) : Math.max(target, tk - dt / THEME_T);
    const k = ease(tk);
    const palette = paper ? PAPER : LIGHT;
    const base = isWinter() ? WINTER_STAGE : DARK;
    lightInk.value = k;
    for (let i = 0; i < 3; i++) bg.setComponent(i, base[i] + (palette[i] - base[i]) * k);
    // reduced motion: перерисовка только при прокрутке, смене размера и темы
    const y = scrollY;
    if (reduce && !dirty && y === lastY && was === tk) return;
    lastY = y; dirty = false;
    let any = false;
    if (local) for (const o of objs) o.g.visible = false;
    for (const o of objs) {
      const a = place(o.g, o.el);
      o.inView = a.vis && (!local || !!o.output);
      if (!local) o.g.visible = o.inView;
      if (o.inView) {
        if (local) any = drawInStage(o, a, dt, k) || any;
        else {
          any = true;
          o.frame(dt, a, k);
          o.el.classList.remove('fallback');
        }
      } else if (o.hide) o.hide();
    }
    if (any) {
      if (!local) renderer.render(scene, camera);
      blank = false; drawn++; frames.push(now); if (frames.length > 121) frames.shift();
    } else if (!blank) {
      if (!local) renderer.clear();
      blank = true;
    }
  }
  addEventListener('resize', resize);
  if (!embedded) {
    addEventListener('catalog:layout', resize);
    addEventListener('site:theme', resize);
  }
  stageSurfaces.addEventListener('change', resize);
  const invalidate = () => { dirty = true; };
  window.visualViewport?.addEventListener('resize', invalidate);
  window.visualViewport?.addEventListener('scroll', invalidate);
  const factories = { spine: addSpine, duo: addDuo, masterclass: addClass, stat: addStat };
  const requested = new Set();
  function loadVisibleStages() {
    for (const el of allStages()) {
      const id = el.dataset.obj;
      if (requested.has(id) || !el.getClientRects().length) continue;
      requested.add(id);
      const load = factories[id] || (() => addFeature(id));
      load().then(() => {
        api.ready = true;
        resize();
      }, fallback(id));
    }
  }

  // для автотестов
  const api = {
    refresh: resize,
    ready: false, objects: () => objs.map((o) => o.k), visible: () => objs.filter((o) => o.inView).map((o) => o.k),
    drawn: () => drawn, blank: () => blank, theme: () => tk,
    fps() { if (frames.length < 2) return 0; return 1000 * (frames.length - 1) / (frames[frames.length - 1] - frames[0]); },
  };
  resize();
  requestAnimationFrame(frame);
  return api;
}
