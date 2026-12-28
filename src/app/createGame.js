import Phaser from 'phaser';
import { ARENA } from '../config/gameConfig.js';
import { BootScene } from '../scenes/BootScene.js';
import { PreloadScene } from '../scenes/PreloadScene.js';
import { MenuScene } from '../scenes/MenuScene.js';

export function createGame(app, extraScenes = []) {
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    width: ARENA.size,
    height: ARENA.size,
    backgroundColor: '#090e1b',
    transparent: false,
    antialias: true,
    resolution: Math.min(window.devicePixelRatio || 1, 2),
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    physics: { default: 'arcade', arcade: { debug: false, fixedStep: true, fps: 60 } },
    scene: [BootScene, PreloadScene, MenuScene, ...extraScenes],
    callbacks: { preBoot: (instance) => instance.registry.set('app', app) },
    input: { activePointers: 3 },
    audio: { noAudio: true },
    banner: false,
  });
  return game;
}
