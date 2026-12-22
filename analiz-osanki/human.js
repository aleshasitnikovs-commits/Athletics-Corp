import * as T from 'three';
import { init } from '../_assets/3d/human-points.js?v=20261208-1';

const view = document.querySelector('#human-view');
const root = document.documentElement;
const canvas = view.querySelector('canvas');
const overlay = view.querySelector('svg');
const buttons = view.querySelectorAll('.zones button');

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
  const hipL=joint('LeftUpLeg'), hipR=joint('RightUpLeg');
  const ear=head.clone();
  ear.y+=span*.21;
  const zones=[
    [[right,left],['Плечо слева на экране','Плечо справа на экране'],'Линия плеч'],
    [[hipR,hipL],['Таз слева на экране','Таз справа на экране'],'Линия таза'],
    [[left,ear],['Плечо','Ухо'],'Голова относительно плеча']
  ];
  const box=new T.Box3().setFromObject(human.mesh,true);
  box.getCenter(center);
  const height=box.max.y-box.min.y;
  const pins=[...view.querySelectorAll('.pin')];
  const offsets=zones.map(()=>[0,0]);
  let zone=0, scale, points, drag;
  const profile=()=>zone===2;
  const angle=([[x,y],[u,v]])=>Math.atan2(profile()?u-x:y-v,profile()?y-v:u-x)*180/Math.PI;
  const degrees=a=>Math.abs(a).toFixed(1).replace('.',',')+'°';
  function measure(){
    const coords=points.map((point,i)=>{
      const xy=point.slice();
      xy[profile()?0:1]+=offsets[zone][i]*scale;
      const pin=pins[i];
      pin.style.left=xy[0]+'px';
      pin.style.top=xy[1]+'px';
      return xy;
    });
    const [[x,y],[u,v]]=coords;
    const guide=profile()?'M'+x+' 8V'+(canvas.clientHeight*.65):'M6 '+y+'H'+(canvas.clientWidth-6);
    overlay.innerHTML='<path d="'+guide+'" stroke="currentColor" stroke-dasharray="5 5"/>'+
      '<path d="M'+x+' '+y+' L'+u+' '+v+'" stroke="var(--halo)" stroke-width="5"/>'+
      '<path d="M'+x+' '+y+' L'+u+' '+v+'" stroke="currentColor" stroke-width="2"/>';
    const a=angle(coords);
    const direction=Math.abs(a)<.05?'':profile()?(a>0?' вправо':' влево'):(a>0?' выше справа':' выше слева');
    view.querySelector('output').value=degrees(a)+direction;
    view.querySelector('.reading span').textContent=zones[zone][2]+' · было '+degrees(angle(points));
  }
  function draw(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    renderer.setSize(w,h,false);
    const half=Math.max(height*.525,span*1.12*h/w);
    scale=h/(half*2);
    camera.top=half;camera.bottom=-half;
    camera.right=half*w/h;camera.left=-camera.right;
    camera.position.copy(center);
    camera.position[profile()?'x':'z']+=3;
    camera.lookAt(center);
    camera.updateProjectionMatrix();
    human.points.material.uniforms.uLight.value=['light','winter'].includes(root.dataset.siteTheme)?1:0;
    human.update();
    renderer.render(scene,camera);
    points=zones[zone][0].map(point=>{
      const v=point.clone().project(camera);
      return [(1+v.x)*w/2,(1-v.y)*h/2];
    });
    measure();
  }
  function select(index){
    zone=index;
    drag=null;
    buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
    view.querySelector('.projection').classList.toggle('profile',profile());
    const axis=profile()?'влево или вправо':'вверх или вниз';
    pins.forEach((pin,i)=>pin.setAttribute('aria-label',zones[zone][1][i]+'. Перемещайте '+axis+' мышью или стрелками'));
    view.querySelector('figcaption').textContent=profile()
      ? 'Сдвиньте метку у уха в сторону. Сравните линию от плеча к уху с пунктирной вертикалью.'
      : 'Потяните метку вверх или вниз. Угол показывает наклон линии '+(zone?'таза':'плеч')+' относительно горизонтали.';
    draw();
  }
  function move(i,value){
    offsets[zone][i]=T.MathUtils.clamp(value,-span*.13,span*.13);
    measure();
  }
  pins.forEach((pin,i)=>{
    const axis=e=>profile()?e.clientX:e.clientY;
    pin.onpointerdown=e=>{
      if(drag||e.button!==0)return;
      pin.setPointerCapture(e.pointerId);
      drag={id:e.pointerId,start:axis(e),offset:offsets[zone][i]};
    };
    pin.onpointermove=e=>{
      if(drag?.id===e.pointerId)move(i,drag.offset+(axis(e)-drag.start)/scale);
    };
    pin.onlostpointercapture=e=>{if(drag?.id===e.pointerId)drag=null;};
    pin.onkeydown=e=>{
      const keys=profile()?['ArrowLeft','ArrowRight']:['ArrowUp','ArrowDown'];
      if(!keys.includes(e.key))return;
      e.preventDefault();
      move(i,offsets[zone][i]+(e.key===keys[0]?-1:1)*span*.01);
    };
  });
  buttons.forEach((b,i)=>b.onclick=()=>select(i));
  view.querySelector('.reset').onclick=()=>{offsets[zone].fill(0);measure();};
  view.hidden=false;
  select(0);
  new ResizeObserver(draw).observe(canvas);
  new MutationObserver(draw).observe(root,{attributes:true,attributeFilter:['data-site-theme']});
}
mount().catch(error=>{view.hidden=true;console.warn('Posture preview',error);});
