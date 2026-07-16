export const scene = new THREE.Scene();
// En lidt blødere og dybere himmelfarve
scene.background = new THREE.Color(0x9bd4f5);

// Vi trækker tågen markant tættere på (0.018 -> 0.028), så kanten af verden smelter perfekt sammen med himlen!
scene.fog = new THREE.FogExp2(0x9bd4f5, 0.028);

export const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 900);
camera.position.set(0, 8.5, 14);

export const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

export const controls = new THREE.OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.maxPolarAngle = Math.PI / 2 - 0.05; // Forhindrer kameraet i at gå under jorden
controls.minDistance = 6;
controls.maxDistance = 24;
controls.target.set(0, 1, -1);

export const raycaster = new THREE.Raycaster();
export const mouse = new THREE.Vector2();

export const ambient = new THREE.AmbientLight(0xffffff, 0.65);
scene.add(ambient);

export const sun = new THREE.DirectionalLight(0xfff5db, 1.3);
sun.position.set(18, 32, 12);
sun.castShadow = true;
sun.shadow.mapSize.set(1536, 1536);
sun.shadow.camera.left = -35;
sun.shadow.camera.right = 35;
sun.shadow.camera.top = 35;
sun.shadow.camera.bottom = -35;
scene.add(sun);

export const fill = new THREE.HemisphereLight(0xbfe9ff, 0x56743b, 0.5);
scene.add(fill);

export const mats = {
  white: new THREE.MeshStandardMaterial({ color: 0xf6f2e8, roughness: 0.62 }),
  black: new THREE.MeshStandardMaterial({ color: 0x1b1b1b, roughness: 0.35 }),
  orange: new THREE.MeshStandardMaterial({ color: 0xf39b24, roughness: 0.45 }),
  red: new THREE.MeshStandardMaterial({ color: 0xc73632, roughness: 0.56 }),
  egg: new THREE.MeshStandardMaterial({ color: 0xfff4bf, roughness: 0.48 }),
  goldEgg: new THREE.MeshStandardMaterial({ color: 0xffcc42, roughness: 0.35, metalness: 0.15 }),
  wood: new THREE.MeshStandardMaterial({ color: 0x7a4b28, roughness: 0.72 }),
  darkWood: new THREE.MeshStandardMaterial({ color: 0x3f2517, roughness: 0.78 }),
  roof: new THREE.MeshStandardMaterial({ color: 0x5a2d24, roughness: 0.68 }),
  redPaint: new THREE.MeshStandardMaterial({ color: 0xb93b31, roughness: 0.72 }),
  crate: new THREE.MeshStandardMaterial({ color: 0xb87837, roughness: 0.7 })
};

function makeGrassTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 160;
  canvas.height = 160;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#538233"; // Lidt dybere grøn
  ctx.fillRect(0, 0, 160, 160);
  for (let i = 0; i < 600; i++) {
    const shade = Math.random() > 0.5 ? "#659641" : "#436928";
    ctx.strokeStyle = shade;
    ctx.lineWidth = 1;
    const x = Math.random() * 160;
    const y = Math.random() * 160;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (Math.random() - 0.5) * 3, y - 4 - Math.random() * 3);
    ctx.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(30, 30);
  return texture;
}

// VI SKIFTER FRA PLANE TIL EN ENORM CIRKEL (radius 55), så jorden ikke har firkantede hjørner!
const lawn = new THREE.Mesh(
  new THREE.CircleGeometry(55, 32),
  new THREE.MeshStandardMaterial({ map: makeGrassTexture(), roughness: 0.95 })
);
lawn.rotation.x = -Math.PI / 2;
lawn.receiveShadow = true;
scene.add(lawn);

function addFence() {
  const railGeo = new THREE.BoxGeometry(1.9, 0.12, 0.12);
  const postGeo = new THREE.BoxGeometry(0.16, 0.78, 0.16);
  // Hegnet indrammer nu et mindre, hyggeligt firkantet spilområde i midten
  for (let side = 0; side < 4; side++) {
    for (let i = -14; i <= 14; i += 2) {
      const post = new THREE.Mesh(postGeo, mats.wood);
      const railA = new THREE.Mesh(railGeo, mats.wood);
      const railB = new THREE.Mesh(railGeo, mats.wood);
      const edge = 16; 
      if (side < 2) {
        post.position.set(i, 0.39, side === 0 ? -edge : edge);
        railA.position.set(i, 0.55, side === 0 ? -edge : edge);
        railB.position.set(i, 0.3, side === 0 ? -edge : edge);
      } else {
        post.position.set(side === 2 ? -edge : edge, 0.39, i);
        railA.position.set(side === 2 ? -edge : edge, 0.55, i);
        railB.position.set(side === 2 ? -edge : edge, 0.3, i);
        railA.rotation.y = Math.PI / 2;
        railB.rotation.y = Math.PI / 2;
      }
      post.castShadow = true;
      railA.castShadow = true;
      railB.castShadow = true;
      scene.add(post, railA, railB);
    }
  }
}

function addNature() {
  const trunkGeo = new THREE.CylinderGeometry(0.2, 0.3, 1.8, 10);
  const crownGeo = new THREE.SphereGeometry(1.1, 16, 16);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x66462c, roughness: 0.85 });
  const crownMat = new THREE.MeshStandardMaterial({ color: 0x367337, roughness: 0.85 });

  // Vi genererer 36 træer i en tilfældig ring UDEN FOR hegnet for at skabe en naturlig skov-horisont
  for (let i = 0; i < 36; i++) {
    const angle = (i / 36) * Math.PI * 2 + (Math.random() - 0.5) * 0.15;
    const radius = 20 + Math.random() * 12; // Placeret sikkert uden for hegnet
    
    const x = Math.sin(angle) * radius;
    const z = Math.cos(angle) * radius;

    const trunk = new THREE.Mesh(trunkGeo, trunkMat);
    trunk.position.set(x, 0.9, z);
    trunk.castShadow = true;

    const crown = new THREE.Mesh(crownGeo, crownMat);
    // Variabel højde og størrelse på trækronerne for et mere organisk look
    const sizeY = 0.9 + Math.random() * 0.4;
    const sizeXZ = 0.9 + Math.random() * 0.3;
    crown.scale.set(sizeXZ, sizeY, sizeXZ);
    crown.position.set(x, 2.2 + (Math.random() * 0.3), z);
    crown.castShadow = true;

    scene.add(trunk, crown);
  }
}


// --- STJERNE-SYSTEM ---
const starGeo = new THREE.BufferGeometry();
const starVertices = [];
for (let i = 0; i < 800; i++) {
  // Placerer stjernerne langt væk
  starVertices.push((Math.random() - 0.5) * 200, Math.random() * 60 + 10, (Math.random() - 0.5) * 200);
}
starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starVertices, 3));
export const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.08 }));
scene.add(stars);
stars.visible = false; // Skjult som standard

addFence();
addNature();