import * as THREE from 'three';

export const isWinter = () => document.documentElement.dataset.siteTheme === 'winter';

// Coordinates are in the same model space as the people and furniture.
const rooms = {
  concierge: [.68, .01, -.70, .83],
  seminar: [-.74, .01, -.62, .68],
  studio: [.03, .01, -.68, .72],
  coworking: [.98, .01, -.72, .76],
  trainer: [.81, .01, -.62, .66],
  food: [.77, .01, -.63, .67],
  masterclass: [1.73, -.76, -.92, 1.38],
};

function dotCloud(positions, colors, size, opacity) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  return new THREE.Points(geometry, new THREE.PointsMaterial({
    size, sizeAttenuation: false, vertexColors: true, transparent: true, opacity, depthWrite: false,
  }));
}

function tree() {
  const tree = new THREE.Group();
  const needles = [], needleColors = [], lights = [], lightColors = [];
  const green = new THREE.Color(), lamp = new THREE.Color();
  const palette = [0xf6c783, 0xf3dbbe, 0x9bbdff, 0xdb566b];
  for (let tier = 0; tier < 9; tier++) {
    const height = .12 + tier * .084;
    const radius = (.28 - tier * .024);
    for (let i = 0; i < 128; i++) {
      const direction = i * 2.39996 + tier * .38;
      const arm = (i % 23) / 22;
      const r = radius * (.26 + .74 * arm) * (.93 + .07 * Math.cos(i * 3.13));
      const y = height + (1 - arm) * .096 + Math.sin(i * 5.41) * .027;
      needles.push(Math.cos(direction) * r, y, Math.sin(direction) * r);
      green.setHSL(.447 + .035 * Math.sin(i * 2.7), .32, .36 + .23 * arm);
      needleColors.push(green.r, green.g, green.b);
    }
    for (let i = 0; i < 7; i++) {
      const angle = i * Math.PI * 2 / 7 + tier * .53;
      lights.push(radius * Math.cos(angle), height + .014, radius * Math.sin(angle));
      lamp.set(palette[(i + tier) % palette.length]);
      lightColors.push(lamp.r, lamp.g, lamp.b);
    }
  }
  tree.add(dotCloud(needles, needleColors, 1.55, .74), dotCloud(lights, lightColors, 2.8, .97));
  const tip = star();
  tip.position.y = .93;
  tree.add(tip);
  return tree;
}

function star() {
  const positions = [], colors = [];
  const warm = new THREE.Color(0xf6cb8c);
  for (let axis = 0; axis < 3; axis++) {
    const a = axis * Math.PI / 3;
    for (let i = -4; i <= 4; i++) {
      const r = i * .013;
      positions.push(r * Math.cos(a), r * Math.sin(a), 0);
      colors.push(warm.r, warm.g, warm.b);
    }
  }
  return dotCloud(positions, colors, 2.05, .96);
}

export function catalogWinterDetail(parent, name, accent = [.75, .88, -.12]) {
  const room = rooms[name];
  const detail = room ? tree() : star();
  detail.name = room ? 'winter-tree' : 'winter-star';
  detail.position.set(...(room ? room.slice(0, 3) : accent));
  if (room) detail.scale.setScalar(room[3]);
  detail.visible = isWinter();
  parent.add(detail);
  return function refresh(time = 0) {
    detail.visible = isWinter();
    if (room && detail.visible) detail.children[1].material.opacity = .85 + .12 * Math.sin(time * 1.3);
  };
}
