export const saveKey = "chicken-sim-save-v2";

export const state = {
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

export function coopCapacity() {
  return state.hasCoop ? 8 + state.coopLevel * 6 : 0;
}