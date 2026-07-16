import { scene, mats } from './scene.js';
import { state, coopCapacity } from './state.js';
import { updateUi, popup, formatMoney, setLog } from './ui.js';

const bodyGeo = new THREE.SphereGeometry(0.38, 24, 24);
const headGeo = new THREE.SphereGeometry(0.22, 24, 24);
const eyeGeo = new THREE.SphereGeometry(0.032, 12, 12);
const wingGeo = new THREE.SphereGeometry(0.18, 16, 16);
const legGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.18, 8);
const beakGeo = new THREE.ConeGeometry(0.055, 0.14, 16);
const eggGeo = new THREE.SphereGeometry(0.15, 18, 18);

export const chickens = [];
export const wildEggs = [];
export const clickable = [];
export let coop = null;
export let feedMill = null;

// --- PARTIKEL-SYSTEM (JUICE) ---
export const particles = [];
// En lidt større og mere varieret geometrisk form til skallerne
const particleGeo = new THREE.BoxGeometry(0.14, 0.14, 0.14);

export function createExplosion(x, y, z, isGolden = false) {
  const mat = isGolden ? mats.goldEgg : mats.egg;
  // Sat op til 24 partikler for en meget mere synlig effekt!
  const particleCount = 24; 

  for (let i = 0; i < particleCount; i++) {
    const particle = new THREE.Mesh(particleGeo, mat);
    
    // Vi giver skallerne tilfældige størrelser, så det ser naturligt ud
    const randomScale = 0.6 + Math.random() * 0.8;
    particle.scale.set(randomScale, randomScale, randomScale);
    
    particle.position.set(x, y, z);
    
    // Vi skyder dem ud i en flot halvkugle (opad og udad) med mere fart (før 0.12, nu 0.22)
    const angle = Math.random() * Math.PI * 2;
    const speed = 0.05 + Math.random() * 0.17; 
    
    particle.userData = {
      velocity: new THREE.Vector3(
        Math.cos(angle) * speed,
        (Math.random() * 0.18) + 0.1, // Kraftigt skub opad
        Math.sin(angle) * speed
      ),
      life: 1.0,
      spinSpeed: {
        x: (Math.random() - 0.5) * 0.3,
        y: (Math.random() - 0.5) * 0.3,
        z: (Math.random() - 0.5) * 0.3
      }
    };
    
    particle.castShadow = true;
    scene.add(particle);
    particles.push(particle);
  }
}

export function updateParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    // Partiklerne forsvinder en lille smule langsommere, så man når at se dem (2.2 -> 1.8)
    p.userData.life -= dt * 1.8;

    if (p.userData.life <= 0) {
      scene.remove(p);
      particles.splice(i, 1);
    } else {
      // Bevægelse baseret på retning
      p.position.add(p.userData.velocity);
      
      // Tyngdekraft (trækker dem nedad mod græsset)
      p.userData.velocity.y -= 0.009; 
      
      // Skalerer dem flydende ned i størrelse, før de forsvinder helt
      const s = p.userData.life;
      p.scale.set(s, s, s);
      
      // Vildere og mere tilfældig rotation i luften
      p.rotation.x += p.userData.spinSpeed.x;
      p.rotation.y += p.userData.spinSpeed.y;
      p.rotation.z += p.userData.spinSpeed.z;
    }
  }
}

export function createChicken(x, z) {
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
  updateUi(chickens.length, wildEggs.length);
}

function eggDelay() {
  return Math.max(2.4, 7.5 - state.feedLevel * 0.62 + Math.random() * 3.4);
}

export function dropEgg(x, z, isGolden = false) {
  const egg = new THREE.Mesh(eggGeo, isGolden ? mats.goldEgg : mats.egg);
  egg.scale.set(1, 1.42, 1);
  egg.position.set(x, 0.35, z);
  egg.rotation.set(0.28, Math.random() * Math.PI, (Math.random() - 0.5) * 0.6);
  egg.castShadow = true;
  egg.userData = { type: "egg", isGolden, bounce: 0 };
  scene.add(egg);
  wildEggs.push(egg);
  clickable.push(egg);
  updateUi(chickens.length, wildEggs.length);
}

export function buildCoopModel() {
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

export function buildFeedMill() {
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

export function collectCoopEggs(x, y) {
  if (!state.hasCoop || state.coopEggs <= 0) return;
  const total = state.coopEggs * state.eggValue;
  state.money += total;
  popup("+" + formatMoney(total), x, y);
  state.coopEggs = 0;
  setLog("Hønsehuset blev tømt. Pænt stykke arbejde.");
  updateUi(chickens.length, wildEggs.length);
}

export function moveChicken(chicken, dt, time) {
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
      updateUi(chickens.length, wildEggs.length);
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