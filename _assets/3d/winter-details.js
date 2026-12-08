// Three crossing axes form six arms in the same point sprites the scene already draws.
export const winterFlake = `
float winterFlake(vec2 p) {
  float radius = length(p);
  float arm = min(abs(p.y), min(abs(dot(p, vec2(.866, .5))), abs(dot(p, vec2(.866, -.5)))));
  return (1. - smoothstep(.055, .16, arm)) * (1. - smoothstep(.32, .50, radius));
}
`;

let hatParts;
export function attachWinterHat(THREE, scene, mesh, placement, {lighting = true} = {}) {
  const {bones, boneInverses} = mesh.skeleton;
  const index = bones.findIndex(bone => /^(?:mixamorig:?)?head$/i.test(bone.name));
  const head = bones[index];
  if (!head) return null;

  const position = mesh.geometry.getAttribute('position');
  const point = new THREE.Vector3();
  const crown = new THREE.Box3();
  let top = -Infinity;
  mesh.skeleton.update();
  for (let i = 0; i < position.count; i++) {
    mesh.getVertexPosition(i, point).applyMatrix4(mesh.matrixWorld);
    top = Math.max(top, point.y);
  }
  for (let i = 0; i < position.count; i++) {
    mesh.getVertexPosition(i, point).applyMatrix4(mesh.matrixWorld);
    if (point.y > top - .095) crown.expandByPoint(point);
  }

  const anchor = crown.getCenter(new THREE.Vector3());
  const crownSize = crown.getSize(new THREE.Vector3());
  const brimX = THREE.MathUtils.clamp((crownSize.x * .5 + .01) / .106, .86, 1.02);
  const brimZ = THREE.MathUtils.clamp((crownSize.z * .5 + .01) / .118, .88, 1.04);
  anchor.y = top - .044;
  head.worldToLocal(anchor);
  const rest = head.getWorldQuaternion(new THREE.Quaternion()).invert();
  const facing = new THREE.Quaternion(), heading = new THREE.Quaternion();
  const translation = new THREE.Vector3(), scale = new THREE.Vector3();
  const transform = new THREE.Matrix4();
  const headBind = boneInverses[index].clone().invert();
  const group = createWinterHat(THREE);
  group.visible = false;
  scene.add(group);
  if (lighting) {
    scene.add(new THREE.HemisphereLight(0xebf0ff,0xa27c89,1.35));
    const key = new THREE.DirectionalLight(0xffe6d9,1.65);
    key.position.set(1,3,4);
    scene.add(key);
  }
  return {
    update(visible, pose, surface = placement) {
      group.visible = visible;
      if (!visible) return;
      if (pose) {
        transform.fromArray(pose, index * 16).multiply(headBind)
          .premultiply(mesh.bindMatrixInverse).premultiply(mesh.matrixWorld);
      } else transform.copy(head.matrixWorld);
      group.position.copy(anchor).applyMatrix4(transform).applyMatrix4(surface);
      surface.decompose(translation, heading, scale);
      facing.setFromRotationMatrix(transform.extractRotation(transform));
      group.quaternion.copy(heading).multiply(facing).multiply(rest);
      group.scale.set(scale.x * brimX, scale.y, scale.z * brimZ);
    },
  };
}

export function createWinterHat(THREE) {
  if (!hatParts) hatParts = buildWinterHat(THREE);
  const group = hatParts.clone();
  group.name = 'winter-hat';
  return group;
}

function buildWinterHat(THREE) {
  const group = new THREE.Group();
  const red = new THREE.MeshPhongMaterial({color:0xc02440, shininess:10});
  const fur = new THREE.MeshPhongMaterial({color:0xfff6e8, shininess:4});
  const profile = [[.106,0],[.103,.034],[.086,.072],[.067,.109],[.046,.137],[.024,.152],[0,.16]]
    .map(([r,y]) => new THREE.Vector2(r,y));
  const fabric = new THREE.LatheGeometry(profile, 24);
  const vertices = fabric.getAttribute('position');
  for (let i = 0; i < vertices.count; i++) {
    const bend = Math.pow(vertices.getY(i) / .16, 2);
    vertices.setXYZ(i, vertices.getX(i) + .061 * bend, vertices.getY(i), vertices.getZ(i) - .093 * bend);
  }
  fabric.computeVertexNormals();
  const brim = new THREE.Mesh(new THREE.TorusGeometry(.098,.019,10,30),fur);
  brim.rotation.x = Math.PI / 2;
  brim.scale.y = 1.12;
  const pom = new THREE.Mesh(new THREE.SphereGeometry(.027,16,12),fur);
  pom.position.set(.061,.155,-.093);
  group.add(new THREE.Mesh(fabric,red),brim,pom);
  return group;
}
