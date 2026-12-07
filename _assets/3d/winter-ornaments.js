// The ornaments share the hero renderer and use a separate camera in screen coordinates.
export function createWinterOrnaments(THREE) {
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(0, 1, 0, -1, .1, 400);
  camera.position.z = 180;
  const key = new THREE.DirectionalLight(0xfff0db, 2.4);
  key.position.set(-80, 120, 100);
  const rim = new THREE.DirectionalLight(0xa6c8ff, 1.6);
  rim.position.set(90, 30, -85);
  scene.add(new THREE.HemisphereLight(0xe9f1ff, 0x7d7a93, 1.25), key, rim);

  const gold = new THREE.MeshPhongMaterial({color:0xcfa45e, shininess:80});
  const silver = new THREE.MeshPhongMaterial({color:0x9caec9, shininess:65, specular:0xffffff});
  const glaze = new THREE.MeshPhongMaterial({color:0x9c1837, shininess:92, specular:0xffe6d3});
  const string = new THREE.MeshBasicMaterial({color:0xa78a63});

  const ball = new THREE.Group();
  const sphere = new THREE.Mesh(new THREE.SphereGeometry(29, 30, 22), glaze);
  sphere.rotation.z = .24;
  ball.add(sphere);
  for (const y of [-12, 12]) {
    const radius = Math.sqrt(29 ** 2 - y ** 2);
    const band = new THREE.Mesh(new THREE.TorusGeometry(radius, .62, 5, 40), gold);
    band.rotation.x = Math.PI / 2;
    band.position.y = y;
    ball.add(band);
  }
  const bead = new THREE.SphereGeometry(.92, 6, 5);
  const filigree = new THREE.InstancedMesh(bead, gold, 32);
  const matrix = new THREE.Matrix4();
  for (let i = 0; i < 32; i++) {
    const turn = i * Math.PI / 16;
    const y = Math.sin(turn * 5) * 7;
    const radius = Math.sqrt(29 ** 2 - y ** 2);
    matrix.makeTranslation(Math.cos(turn) * radius, y, Math.sin(turn) * radius);
    filigree.setMatrixAt(i, matrix);
  }
  ball.add(filigree);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(5, 6, 6, 12), gold);
  cap.position.y = 31;
  ball.add(cap);
  const loop = new THREE.Mesh(new THREE.TorusGeometry(3, .7, 6, 14), gold);
  loop.position.y = 36;
  ball.add(loop);
  const ballThread = new THREE.Mesh(new THREE.CylinderGeometry(.42,.42,200,5), string);
  ballThread.position.y = 139;
  ball.add(ballThread);

  const icicle = new THREE.Group();
  const profile = [[0,-37],[3,-25],[9,-7],[12,7],[9,17],[4,24],[4,29]]
    .map(([r,y]) => new THREE.Vector2(r,y));
  const glass = new THREE.Mesh(new THREE.LatheGeometry(profile, 14), silver);
  icicle.add(glass);
  const collar = cap.clone();
  collar.scale.set(.73,.85,.73);
  collar.position.y = 29;
  icicle.add(collar);
  const icicleThread = ballThread.clone();
  icicleThread.position.y = 132;
  icicle.add(icicleThread);
  scene.add(ball, icicle);

  return function draw(renderer, width, height, time, fade, mobile) {
    if (fade <= .001) return;
    if (camera.right !== width || camera.bottom !== -height) {
      camera.right = width;
      camera.bottom = -height;
      camera.updateProjectionMatrix();
    }
    const scale = (mobile ? .62 : 1) * fade;
    ball.position.set(width - (mobile ? 41 : 78), mobile ? -51 : -133, 0);
    ball.rotation.z = Math.sin(time * .94) * .09;
    ball.scale.setScalar(scale);
    icicle.visible = !mobile;
    icicle.position.set(width - 147,-95,-22);
    icicle.rotation.z = Math.sin(time * .82 + 1) * .12;
    icicle.rotation.y = time * .24;
    icicle.scale.setScalar(scale * .83);
    renderer.autoClear = false;
    renderer.clearDepth();
    renderer.render(scene, camera);
    renderer.autoClear = true;
  };
}
