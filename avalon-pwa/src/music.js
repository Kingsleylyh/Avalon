// One track for every screen outside a game, so it doesn't restart when moving between them
export const bgm = new Audio('/bgm.mp3');
bgm.loop = true;
bgm.volume = Number(localStorage.getItem('avalon_volume') ?? 0.3);

export function setVolume(volume) {
  bgm.volume = volume;
  localStorage.setItem('avalon_volume', volume);
}
