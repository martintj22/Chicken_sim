const saveKey = "chicken-sim-save-v2";

const state = {
  money: 0,
  chickens: 1,
  chickenCost: 50,
  hasCoop: false,
  coopLevel: 0,
  coopEggs: 0,
  coopCost: 150,
  coopUpgradeCost: 220,
  feedLevel: 1,
  feedCost: 120,
  eggValue: 10,
  day: 1,
  dayClock: 0
};

const ui = {
  money: document.getElementById("moneyDisplay"),
  chickens: document.getElementById("chickenDisplay"),
  eggs: document.getElementById("eggDisplay"),
  eggValue: document.getElementById("eggValueDisplay"),
  day: document.getElementById("dayDisplay"),
  buyChicken: document.getElementById("buyChicken"),
  buildCoop: document.getElementById("buildCoop"),
  upgradeCoop: document.getElementById("upgradeCoop"),
  buyFeed: document.getElementById("buyFeed"),
  collectCoop: document.getElementById("collectCoop"),
  log: document.getElementById("eventLog")
};

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x8bc9e8);
scene.fog = new THREE.FogExp2(0x8bc9e8, 0.018);

const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 900);
camera.position.set(0, 8.5, 14);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

const controls = new THREE.OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.maxPolarAngle = Math.PI / 2 - 0.04;
controls.minDistance = 6;
controls.maxDistance = 28;
controls.target.set(0, 1, -1);

const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();

const ambient = new THREE.AmbientLight(0xffffff, 0.62);
scene.add(ambient);

const sun = new THREE.DirectionalLight(0xfff5db, 1.24);
sun.position.set(18, 32, 12);
sun.castShadow = true;
sun.shadow.mapSize.set(1536, 1536);
sun.shadow.camera.left = -30;
sun.shadow.camera.right = 30;
sun.shadow.camera.top = 30;
sun.shadow.camera.bottom = -30;
scene.add(sun);

const fill = new THREE.HemisphereLight(0xbfe9ff, 0x56743b, 0.45);
scene.add(fill);

const mats = {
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

const bodyGeo = new THREE.SphereGeometry(0.38, 24, 24);
const headGeo = new THREE.SphereGeometry(0.22, 24, 24);
const eyeGeo = new THREE.SphereGeometry(0.032, 12, 12);
const wingGeo = new THREE.SphereGeometry(0.18, 16, 16);
const legGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.18, 8);
const beakGeo = new THREE.ConeGeometry(0.055, 0.14, 16);
const eggGeo = new THREE.SphereGeometry(0.15, 18, 18);

const chickens = [];
const wildEggs = [];
const clickable = [];
let coop = null;
let feedMill = null;
let time = 0;

function makeGrassTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 160;
  canvas.height = 160;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#4d772f";
  ctx.fillRect(0, 0, 160, 160);
  for (let i = 0; i < 520; i++) {
    const shade = Math.random() > 0.5 ? "#5f8a3a" : "#395c24";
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
  texture.repeat.set(22, 22);
  return texture;
}

const lawn = new THREE.Mesh(
  new THREE.PlaneGeometry(64, 64),
  new THREE.MeshStandardMaterial({ map: makeGrassTexture(), roughness: 0.92 })
);
lawn.rotation.x = -Math.PI / 2;
lawn.receiveShadow = true;
scene.add(lawn);

function addFence() {
  const railGeo = new THREE.BoxGeometry(1.9, 0.12, 0.12);
  const postGeo = new THREE.BoxGeometry(0.16, 0.78, 0.16);
  for (let side = 0; side < 4; side++) {
    for (let i = -14; i <= 14; i += 2) {
      const post = new THREE.Mesh(postGeo, mats.wood);
      const railA = new THREE.Mesh(railGeo, mats.wood);
      const railB = new THREE.Mesh(railGeo, mats.wood);
      const edge = 20;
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

function addTrees() {
  const trunkGeo = new THREE.CylinderGeometry(0.18, 0.24, 1.6, 10);
  const crownGeo = new THREE.SphereGeometry(0.82, 16, 16);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x705036, roughness: 0.8 });
  const crownMat = new THREE.MeshStandardMaterial({ color: 0x3c813d, roughness: 0.85 });
  const spots = [[-14, -13], [14, -12], [-15, 12], [15, 14], [-8, 17], [10, 16]];
  spots.forEach(([x, z], index) => {
    const trunk = new THREE.Mesh(trunkGeo, trunkMat);
    trunk.position.set(x, 0.8, z);
    trunk.castShadow = true;
    const crown = new THREE.Mesh(crownGeo, crownMat);
    crown.position.set(x, 1.8 + (index % 2) * 0.14, z);
    crown.scale.set(1.1, 0.95, 1.1);
    crown.castShadow = true;
    scene.add(trunk, crown);
  });
}

addFence();
addTrees();

function setLog(message) {
  ui.log.textContent = message;
}

function formatMoney(value) {
  return "$" + Math.floor(value).toLocaleString("da-DK");
}

function popup(text, x = window.innerWidth / 2, y = window.innerHeight / 2) {
  const el = document.createElement("div");
  el.className = "popup";
  el.textContent = text;
  el.style.left = x + "px";
  el.style.top = y + "px";
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 920);
}

function updateUi() {
  state.chickens = chickens.length;
  ui.money.textContent = formatMoney(state.money);
  ui.chickens.textContent = state.chickens;
  ui.eggs.textContent = state.hasCoop ? state.coopEggs + "/" + coopCapacity() : wildEggs.length;
  ui.eggValue.textContent = formatMoney(state.eggValue);
  ui.day.textContent = "Dag " + state.day;
  ui.buyChicken.textContent = "Køb høne (" + formatMoney(state.chickenCost) + ")";
  ui.buildCoop.textContent = state.hasCoop ? "Hønsehus bygget" : "Byg hønsehus (" + formatMoney(state.coopCost) + ")";
  ui.upgradeCoop.textContent = "Udvid hønsehus (" + formatMoney(state.coopUpgradeCost) + ")";
  ui.buyFeed.textContent = "Bedre foder (" + formatMoney(state.feedCost) + ")";
  ui.collectCoop.textContent = "Tøm hønsehus (" + formatMoney(state.coopEggs * state.eggValue) + ")";

  ui.buyChicken.disabled = state.money < state.chickenCost;
  ui.buildCoop.disabled = state.hasCoop || state.money < state.coopCost;
  ui.upgradeCoop.disabled = !state.hasCoop || state.money < state.coopUpgradeCost || state.coopLevel >= 5;
  ui.buyFeed.disabled = state.money < state.feedCost || state.feedLevel >= 7;
  ui.collectCoop.disabled = !state.hasCoop || state.coopEggs <= 0;
}

function coopCapacity() {
  return state.hasCoop ? 8 + state.coopLevel * 6 : 0;
}

function createChicken(x, z) {
  const chicken = new THREE.Group();
  const body = new THREE.Mesh(bodyGeo, mats.white);
  body.scale.set(1, 1, 1.18);
  body.position.y = 0.45;
  body.castShadow = true;
  chicken.add(body);

  const head = new THREE.Mesh(headGeo, mats.white);
  head.position.set(0, 0.3, 0.31);
  head.castShadow = true;
  body.add(head);

  const comb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 10), mats.red);
  comb.scale.set(0.7, 1.25, 0.8);
  comb.position.set(0, 0.5, 0.25);
  body.add(comb);

  const beak = new THREE.Mesh(beakGeo, mats.orange);
  beak.rotation.x = Math.PI / 1.82;
  beak.position.set(0, 0.29, 0.53);
  body.add(beak);

  const leftEye = new THREE.Mesh(eyeGeo, mats.black);
  leftEye.position.set(0.13, 0.36, 0.46);
  const rightEye = leftEye.clone();
  rightEye.position.x = -0.13;
  body.add(leftEye, rightEye);

  const leftWing = new THREE.Mesh(wingGeo, mats.white);
  leftWing.scale.set(0.18, 0.8, 1.1);
  leftWing.position.set(0.36, 0, 0);
  const rightWing = leftWing.clone();
  rightWing.position.x = -0.36;
  body.add(leftWing, rightWing);

  const leftLeg = new THREE.Group();
  leftLeg.position.set(0.14, 0.15, 0);
  leftLeg.add(new THREE.Mesh(legGeo, mats.orange));
  const rightLeg = new THREE.Group();
  rightLeg.position.set(-0.14, 0.15, 0);
  rightLeg.add(new THREE.Mesh(legGeo, mats.orange));
  chicken.add(leftLeg, rightLeg);

  chicken.position.set(x, 0, z);
  chicken.userData = {
    state: "wander",
    targetAngle: Math.random() * Math.PI * 2,
    currentAngle: Math.random() * Math.PI * 2,
    speed: 0.02 + Math.random() * 0.03,
    changeTimer: 1 + Math.random() * 3,
    eggTimer: eggDelay(),
    body,
    leftLeg,
    rightLeg,
    leftWing,
    rightWing
  };

  scene.add(chicken);
  chickens.push(chicken);
  updateUi();
}

function eggDelay() {
  return Math.max(2.4, 7.5 - state.feedLevel * 0.62 + Math.random() * 3.4);
}

function dropEgg(x, z, isGolden = false) {
  const egg = new THREE.Mesh(eggGeo, isGolden ? mats.goldEgg : mats.egg);
  egg.scale.set(1, 1.42, 1);
  egg.position.set(x, 0.35, z);
  egg.rotation.set(0.28, Math.random() * Math.PI, (Math.random() - 0.5) * 0.6);
  egg.castShadow = true;
  egg.userData = { type: "egg", isGolden, bounce: 0 };
  scene.add(egg);
  wildEggs.push(egg);
  clickable.push(egg);
  updateUi();
}

function buildCoopModel() {
  if (coop) scene.remove(coop);
  coop = new THREE.Group();
  coop.position.set(0, 0, -5.6);

  const house = new THREE.Mesh(new THREE.BoxGeometry(3.2 + state.coopLevel * 0.35, 2.05, 2.65), mats.redPaint);
  house.position.y = 1.04;
  house.castShadow = true;
  house.receiveShadow = true;
  house.userData.type = "coop";
  coop.add(house);
  clickable.push(house);

  const roofLeft = new THREE.Mesh(new THREE.BoxGeometry(2.35 + state.coopLevel * 0.25, 0.16, 2.95), mats.roof);
  roofLeft.position.set(-0.95, 2.32, 0);
  roofLeft.rotation.z = 0.48;
  roofLeft.castShadow = true;
  const roofRight = roofLeft.clone();
  roofRight.position.x = 0.95;
  roofRight.rotation.z = -0.48;
  coop.add(roofLeft, roofRight);

  const door = new THREE.Mesh(new THREE.BoxGeometry(0.82, 1.22, 0.08), mats.darkWood);
  door.position.set(0, 0.62, 1.36);
  door.userData.type = "coop";
  coop.add(door);
  clickable.push(door);

  const sign = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.38, 0.1), mats.darkWood);
  sign.position.set(0, 1.72, 1.39);
  sign.userData.type = "coop";
  coop.add(sign);
  clickable.push(sign);

  scene.add(coop);
  coop.scale.set(0.001, 0.001, 0.001);
  let scale = 0.001;
  const grow = setInterval(() => {
    scale += 0.08;
    const s = Math.min(1, Math.sin(scale * Math.PI / 2));
    coop.scale.set(s, s, s);
    if (scale >= 1) clearInterval(grow);
  }, 16);
}

function buildFeedMill() {
  if (feedMill) scene.remove(feedMill);
  feedMill = new THREE.Group();
  feedMill.position.set(-5.2, 0, -2);

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1, 1.25, 8), mats.crate);
  base.position.y = 0.62;
  base.castShadow = true;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.1, 0.75, 8), mats.roof);
  roof.position.y = 1.62;
  roof.castShadow = true;
  const blades = new THREE.Group();
  blades.position.set(0, 1.1, 0.92);
  blades.userData.spin = true;
  for (let i = 0; i < 4; i++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.78, 0.06), mats.darkWood);
    blade.position.y = 0.38;
    blade.rotation.z = i * Math.PI / 2;
    blades.add(blade);
  }
  feedMill.add(base, roof, blades);
  scene.add(feedMill);
}

function collectCoopEggs(x, y) {
  if (!state.hasCoop || state.coopEggs <= 0) return;
  const total = state.coopEggs * state.eggValue;
  state.money += total;
  popup("+" + formatMoney(total), x, y);
  state.coopEggs = 0;
  setLog("Hønsehuset blev tømt. Pænt stykke arbejde.");
  updateUi();
}

function buyChicken() {
  if (state.money < state.chickenCost) return;
  state.money -= state.chickenCost;
  createChicken((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8);
  state.chickenCost = Math.floor(state.chickenCost * 1.23 + 8);
  setLog("En ny høne er flyttet ind på gården.");
  updateUi();
}

function buyCoop() {
  if (state.hasCoop || state.money < state.coopCost) return;
  state.money -= state.coopCost;
  state.hasCoop = true;
  state.coopLevel = 1;
  buildCoopModel();
  setLog("Hønsehuset er bygget. Hønsene afleverer nu æg derinde.");
  updateUi();
}

function upgradeCoop() {
  if (!state.hasCoop || state.coopLevel >= 5 || state.money < state.coopUpgradeCost) return;
  state.money -= state.coopUpgradeCost;
  state.coopLevel++;
  state.coopUpgradeCost = Math.floor(state.coopUpgradeCost * 1.55);
  buildCoopModel();
  setLog("Hønsehuset er udvidet til niveau " + state.coopLevel + ".");
  updateUi();
}

function buyFeed() {
  if (state.feedLevel >= 7 || state.money < state.feedCost) return;
  state.money -= state.feedCost;
  state.feedLevel++;
  state.eggValue += 4 + state.feedLevel;
  state.feedCost = Math.floor(state.feedCost * 1.48);
  buildFeedMill();
  setLog("Foderet er forbedret. Æggene bliver mere værd, og hønsene lægger dem hurtigere.");
  updateUi();
}

function saveGame() {
  const data = {
    state,
    chickenPositions: chickens.map((chicken) => ({
      x: chicken.position.x,
      z: chicken.position.z,
      eggTimer: chicken.userData.eggTimer
    }))
  };
  localStorage.setItem(saveKey, JSON.stringify(data));
  setLog("Spillet er gemt i browseren.");
}

function loadGame() {
  const raw = localStorage.getItem(saveKey);
  if (!raw) return false;
  try {
    const data = JSON.parse(raw);
    Object.assign(state, data.state);
    chickens.splice(0).forEach((chicken) => scene.remove(chicken));
    const positions = data.chickenPositions && data.chickenPositions.length ? data.chickenPositions : [{ x: 2, z: 2 }];
    positions.forEach((item) => createChicken(item.x, item.z));
    if (state.hasCoop) buildCoopModel();
    if (state.feedLevel > 1) buildFeedMill();
    setLog("Gemt spil indlæst.");
    updateUi();
    return true;
  } catch (error) {
    localStorage.removeItem(saveKey);
    return false;
  }
}

function resetGame() {
  localStorage.removeItem(saveKey);
  location.reload();
}

function handlePointer(event) {
  if (event.target.closest("#hud")) return;
  mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
  mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(mouse, camera);
  const hits = raycaster.intersectObjects(clickable, false);
  if (!hits.length) return;
  const obj = hits[0].object;
  if (obj.userData.type === "egg") {
    const index = wildEggs.indexOf(obj);
    if (index >= 0) wildEggs.splice(index, 1);
    const clickIndex = clickable.indexOf(obj);
    if (clickIndex >= 0) clickable.splice(clickIndex, 1);
    scene.remove(obj);
    const value = obj.userData.isGolden ? state.eggValue * 5 : state.eggValue;
    state.money += value;
    popup("+" + formatMoney(value), event.clientX, event.clientY);
    updateUi();
  }
  if (obj.userData.type === "coop") {
    collectCoopEggs(event.clientX, event.clientY);
  }
}

function moveChicken(chicken, dt) {
  const data = chicken.userData;
  data.eggTimer -= dt;

  if (data.eggTimer <= 0 && data.state === "wander") {
    if (state.hasCoop && state.coopEggs < coopCapacity()) {
      data.state = "coop";
    } else {
      dropEgg(chicken.position.x, chicken.position.z, Math.random() < 0.08);
      data.eggTimer = eggDelay();
    }
  }

  if (data.state === "wander") {
    data.changeTimer -= dt;
    if (data.changeTimer <= 0) {
      data.targetAngle = Math.random() * Math.PI * 2;
      data.speed = Math.random() > 0.16 ? 0.018 + Math.random() * 0.04 : 0;
      data.changeTimer = 1.2 + Math.random() * 3.2;
    }
  } else {
    const dx = 0 - chicken.position.x;
    const dz = -4.25 - chicken.position.z;
    const distance = Math.hypot(dx, dz);
    data.targetAngle = Math.atan2(dx, dz);
    data.speed = 0.062;
    if (distance < 0.42) {
      state.coopEggs = Math.min(coopCapacity(), state.coopEggs + 1);
      data.eggTimer = eggDelay();
      data.state = "wander";
      data.targetAngle = Math.PI;
      data.changeTimer = 1.4;
      updateUi();
    }
  }

  const diff = Math.atan2(Math.sin(data.targetAngle - data.currentAngle), Math.cos(data.targetAngle - data.currentAngle));
  data.currentAngle += diff * (data.state === "coop" ? 0.12 : 0.06);
  chicken.rotation.y = data.currentAngle;

  if (data.speed > 0) {
    chicken.position.x += Math.sin(data.currentAngle) * data.speed;
    chicken.position.z += Math.cos(data.currentAngle) * data.speed;
    const dist = Math.hypot(chicken.position.x, chicken.position.z);
    if (dist > 18.5) data.targetAngle = Math.atan2(-chicken.position.x, -chicken.position.z);
    data.body.position.y = 0.45 + Math.abs(Math.sin(time * (data.state === "coop" ? 16 : 12))) * 0.065;
    data.leftLeg.rotation.x = Math.sin(time * 13) * 0.65;
    data.rightLeg.rotation.x = -Math.sin(time * 13) * 0.65;
    data.leftWing.rotation.z = Math.sin(time * 8) * 0.12;
    data.rightWing.rotation.z = -Math.sin(time * 8) * 0.12;
  } else {
    data.body.position.y = 0.45 + Math.sin(time * 3) * 0.012;
  }
}

function animate() {
  requestAnimationFrame(animate);
  const dt = 0.016;
  time += dt;
  state.dayClock += dt;
  if (state.dayClock >= 42) {
    state.dayClock = 0;
    state.day++;
    state.money += chickens.length * 3;
    setLog("Ny dag. Gården fik en lille morgenbonus.");
    updateUi();
  }

  const dayPhase = state.dayClock / 42;
  const sunHeight = Math.sin(dayPhase * Math.PI);
  sun.intensity = 0.55 + sunHeight * 0.92;
  ambient.intensity = 0.42 + sunHeight * 0.28;
  scene.background.lerp(new THREE.Color(sunHeight < 0.18 ? 0x5f7fa7 : 0x8bc9e8), 0.02);

  wildEggs.forEach((egg) => {
    egg.userData.bounce += dt * 2.1;
    if (egg.userData.bounce < 1) {
      egg.position.y = 0.35 + Math.sin(egg.userData.bounce * Math.PI) * 0.38;
    }
    egg.rotation.y += egg.userData.isGolden ? 0.025 : 0.006;
  });

  chickens.forEach((chicken) => moveChicken(chicken, dt));
  if (feedMill) {
    const blades = feedMill.children.find((child) => child.userData.spin);
    if (blades) blades.rotation.z += 0.04;
  }

  controls.update();
  renderer.render(scene, camera);
}

ui.buyChicken.addEventListener("click", buyChicken);
ui.buildCoop.addEventListener("click", buyCoop);
ui.upgradeCoop.addEventListener("click", upgradeCoop);
ui.buyFeed.addEventListener("click", buyFeed);
ui.collectCoop.addEventListener("click", (event) => collectCoopEggs(event.clientX, event.clientY));
document.getElementById("saveGame").addEventListener("click", saveGame);
document.getElementById("resetGame").addEventListener("click", resetGame);
window.addEventListener("pointerdown", handlePointer);
window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

if (!loadGame()) {
  createChicken(2, 2);
  createChicken(-1.2, 1.4);
  state.chickens = chickens.length;
  setLog("Velkommen til gården. Saml æg og byg din første automatiske produktion.");
  updateUi();
}
animate();