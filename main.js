import { state, saveKey } from './state.js';
// Ret denne linje i toppen af main.js:
import { scene, camera, renderer, controls, raycaster, mouse, sun, ambient, stars } from './scene.js';
import { ui, updateUi, setLog, popup, formatMoney } from './ui.js';
import {
  chickens,
  wildEggs,
  clickable,
  coop,
  feedMill,
  createChicken,
  dropEgg,
  buildCoopModel,
  buildFeedMill,
  collectCoopEggs,
  moveChicken,
  createExplosion,
  updateParticles
} from './entities.js';

let time = 0;

function buyChicken() {
  if (state.money < state.chickenCost) return;
  state.money -= state.chickenCost;
  createChicken((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8);
  state.chickenCost = Math.floor(state.chickenCost * 1.23 + 8);
  setLog("En ny høne er flyttet ind på gården.");
  updateUi(chickens.length, wildEggs.length);
}

function buyCoop() {
  if (state.hasCoop || state.money < state.coopCost) return;
  state.money -= state.coopCost;
  state.hasCoop = true;
  state.coopLevel = 1;
  buildCoopModel();
  setLog("Hønsehuset er bygget. Hønsene afleverer nu æg derinde.");
  updateUi(chickens.length, wildEggs.length);
}

function upgradeCoop() {
  if (!state.hasCoop || state.coopLevel >= 5 || state.money < state.coopUpgradeCost) return;
  state.money -= state.coopUpgradeCost;
  state.coopLevel++;
  state.coopUpgradeCost = Math.floor(state.coopUpgradeCost * 1.55);
  buildCoopModel();
  setLog("Hønsehuset er udvidet til niveau " + state.coopLevel + ".");
  updateUi(chickens.length, wildEggs.length);
}

function buyFeed() {
  if (state.feedLevel >= 7 || state.money < state.feedCost) return;
  state.money -= state.feedCost;
  state.feedLevel++;
  state.eggValue += 4 + state.feedLevel;
  state.feedCost = Math.floor(state.feedCost * 1.48);
  buildFeedMill();
  setLog("Foderet er forbedret. Æggene bliver mere værd, og hønsene lægger dem hurtigere.");
  updateUi(chickens.length, wildEggs.length);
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
    updateUi(chickens.length, wildEggs.length);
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
    
    // Lav den tilfredsstillende ægge-sprængning inden ægget fjernes
    createExplosion(obj.position.x, obj.position.y, obj.position.z, obj.userData.isGolden);
    
    scene.remove(obj);
    const value = obj.userData.isGolden ? state.eggValue * 5 : state.eggValue;
    state.money += value;
    popup("+" + formatMoney(value), event.clientX, event.clientY);
    updateUi(chickens.length, wildEggs.length);
  }
  
  if (obj.userData.type === "coop") {
    collectCoopEggs(event.clientX, event.clientY);
  }
}

function animate() {
  requestAnimationFrame(animate);
  const dt = 0.016;
  time += dt;
  state.dayClock += dt;

  // Cyklus: 42 sekunder pr. dag
  if (state.dayClock >= 42) {
    state.dayClock = 0;
    state.day++;
    state.money += chickens.length * 3;
    setLog("En ny dag er begyndt.");
    updateUi(chickens.length, wildEggs.length);
  }

  // --- HØNSE-LOGIK ---
  if (chickens.length > 0) {
    chickens.forEach((chicken) => moveChicken(chicken));
  } else {
    // Hvis dette logges i konsollen, er hønsene forsvundet fra spillet!
    console.log("Ingen høns fundet i arrayet.");
  }

  // Animer æg
  wildEggs.forEach((egg) => {
    egg.rotation.y += 0.01;
    egg.position.y = 0.1 + Math.sin(time * 2) * 0.05;
  });

  // Lys-logik
  const dayPhase = state.dayClock / 42; 
  const sunHeight = Math.sin(dayPhase * Math.PI);
  
  // Farver: Dag (lyseblå) vs Nat (dyb natteblå)
  const skyColor = new THREE.Color(0x9bd4f5).lerp(new THREE.Color(0x1a2a3a), 1 - sunHeight);
  scene.background.set(skyColor);
  if (scene.fog) scene.fog.color.set(skyColor);

  // Stjerner og lysintensitet
  if (stars) stars.visible = sunHeight < 0.2; 
  sun.intensity = sunHeight * 1.5;
  
  // SIKKERHED: Vi sørger for at ambient.intensity aldrig kommer under 0.4, 
  // så vi altid kan se hønsene lidt, selv om natten
  ambient.intensity = 0.4 + (sunHeight * 0.6);

  // Solens position
  sun.position.set(Math.sin(dayPhase * Math.PI * 2) * 20, sunHeight * 30, Math.cos(dayPhase * Math.PI * 2) * 10);

  updateParticles(dt);
  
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

// ... (resten af din main.js)

// HÅRD INITIALISERING
try {
  if (!loadGame()) {
    console.log("Ingen gemt fil - opretter nye høns");
    createChicken(2, 2);
    createChicken(-1.2, 1.4);
    state.chickens = chickens.length;
    updateUi(chickens.length, wildEggs.length);
  } else {
    // Sikkerhedscheck: Hvis loadGame kørte, men vi ikke har nogen høns
    if (chickens.length === 0) {
      console.warn("Spillet loaded, men ingen høns fundet. Opretter nye.");
      createChicken(2, 2);
      createChicken(-1.2, 1.4);
    }
  }
} catch (e) {
  console.error("Fejl under load, tvinger nulstilling:", e);
  resetGame();
}

animate();