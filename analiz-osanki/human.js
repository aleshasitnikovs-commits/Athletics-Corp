import * as T from 'three';
import { init } from '../_assets/3d/human-points.js?v=20261208-1';

const view = document.querySelector('#human-view');
const root = document.documentElement;
const canvas = view.querySelector('canvas');
const overlay = view.querySelector('svg');
const buttons = view.querySelectorAll('button');

async function mount() {
  const renderer = new T.WebGLRenderer({canvas, alpha:true, antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-1,1,1,-1,.01,10);
  const human = await init({
    scene, renderer, modelUrl:'../_assets/3d/human.glb',
    samplesUrl:'../_assets/3d/human-samples-25k.bin', bakedPose:true,
    n:16, refDist:3
  });
  const mixer = new T.AnimationMixer(human.model);
  mixer.clipAction(human.gltf.animations.find(a=>a.name==='idle')).play();
  mixer.setTime(0);
  human.model.updateMatrixWorld(true);
  human.setTransform(1,0,0,0,1,0);
  human.occ.material.colorWrite=false;
  const joint = name => human.mesh.skeleton.bones.find(b=>b.name.endsWith(name)).getWorldPosition(new T.Vector3());
  const left=joint('LeftArm'), right=joint('RightArm'), head=joint('Head');
  const center=left.clone().lerp(right,.5);
  const span=left.distanceTo(right);
  let profile=false;
  function draw() {
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w,h,false);
    const half=span*Math.max(1.05,.89*h/w);
    camera.top=half; camera.bottom=-half;
    camera.right=half*w/h; camera.left=-camera.right;
    camera.position.copy(center);
    camera.position[profile?'x':'z']+=3;
    camera.lookAt(center);
    camera.updateProjectionMatrix();
    human.points.material.uniforms.uLight.value=['light','winter'].includes(root.dataset.siteTheme)?1:0;
    human.update();
    renderer.render(scene,camera);
    const project = point => {
      const v=point.clone().project(camera);
      return [(1+v.x)*w/2,(1-v.y)*h/2];
    };
    const [x,y]=project(left);
    const ear=head.clone();
    ear.y+=span*.21;
    const [u,v]=project(profile?ear:right);
    const guide=profile?'M'+x+' 12V'+h*.8:'M10 '+y+'H'+(w-10);
    overlay.innerHTML='<path d="'+guide+'" stroke="currentColor" stroke-dasharray="5 5" />'+
      '<path d="M'+x+' '+y+' L'+u+' '+v+'" stroke="var(--halo)" stroke-width="5"/>'+
      '<path d="M'+x+' '+y+' L'+u+' '+v+'" stroke="currentColor" stroke-width="2"/>'+
      [[x,y],[u,v]].map(([a,b])=>'<circle cx="'+a+'" cy="'+b+'" r="6" fill="currentColor" stroke="var(--halo)" stroke-width="2"/>').join('');
  }
  function select(side) {
    profile=side;
    buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(Boolean(i)===side)));
    view.querySelector('figcaption').textContent=side
      ? 'В профиль. Проведите взглядом по вертикали через плечо. Где относительно неё находится метка у уха?'
      : 'Спереди. Сравните линию между метками на плечах с пунктирной горизонталью. Так специалист оценивает разницу в высоте плеч.';
    draw();
  }
  buttons.forEach((b,i)=>b.onclick=()=>select(Boolean(i)));
  view.hidden=false;
  select(false);
  new ResizeObserver(draw).observe(canvas);
  new MutationObserver(draw).observe(root,{attributes:true,attributeFilter:['data-site-theme']});
}
mount().catch(error=>{view.hidden=true;console.warn('Posture preview',error);});
