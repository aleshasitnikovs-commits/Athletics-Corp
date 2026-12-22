import * as T from 'three';
import { GLTFLoader } from '../_assets/vendor/three/loaders/GLTFLoader.js';

const view = document.querySelector('#human-view');
async function mount() {
  const {scene} = await new GLTFLoader().loadAsync('../_assets/3d/human.glb');
  const canvas = view.querySelector('canvas');
  const renderer = new T.WebGLRenderer({canvas, alpha:true, antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const material = new T.MeshStandardMaterial({color:0x6889d8, roughness:0.65});
  scene.traverse(node => { if (node.isMesh) node.material = material; });
  const box = new T.Box3().setFromObject(scene,true);
  const center = box.getCenter(new T.Vector3());
  const size = box.getSize(new T.Vector3());
  const key = new T.DirectionalLight(0xffffff,2.4);
  key.position.set(3,5,4);
  scene.add(key,new T.HemisphereLight(0xffffff,0x8293c8,1.6));
  const camera = new T.OrthographicCamera(-1,1,1,-1,0.001*size.y,10*size.y);
  const buttons = view.querySelectorAll('button');
  function render(side) {
    const w=canvas.clientWidth, h=canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w,h,false);
    const y=.54*Math.max(size.y,(side?size.z:size.x)*h/w);
    camera.top=y; camera.bottom=-y;
    camera.right=y*w/h; camera.left=-camera.right;
    camera.updateProjectionMatrix();
    camera.position.copy(center);
    camera.position[side?'x':'z']+=size.y*3;
    camera.lookAt(center);
    renderer.render(scene,camera);
  }
  let side=0;
  buttons.forEach((button,i)=>button.onclick=()=>{
    side=i;
    buttons.forEach((item,j)=>item.setAttribute('aria-pressed',String(i===j)));
    render(side);
  });
  view.hidden=false;
  render(side);
  new ResizeObserver(()=>render(side)).observe(canvas);
}
mount().catch(()=>{view.hidden=true;view.nextElementSibling.style.gridColumn='1/-1';});
