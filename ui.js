import { state, coopCapacity } from './state.js';

export const ui = {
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

export function setLog(message) {
  ui.log.textContent = message;
}

export function formatMoney(value) {
  return "$" + Math.floor(value).toLocaleString("da-DK");
}

export function popup(text, x = window.innerWidth / 2, y = window.innerHeight / 2) {
  const el = document.createElement("div");
  el.className = "popup";
  el.textContent = text;
  el.style.left = x + "px";
  el.style.top = y + "px";
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 920);
}

export function updateUi(chickenCount, eggCount) {
  state.chickens = chickenCount;
  ui.money.textContent = formatMoney(state.money);
  ui.chickens.textContent = state.chickens;
  ui.eggs.textContent = state.hasCoop ? state.coopEggs + "/" + coopCapacity() : eggCount;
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