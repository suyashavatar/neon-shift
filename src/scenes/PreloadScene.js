import Phaser from 'phaser';
import { createTextures } from '../content/textures.js';

export class PreloadScene extends Phaser.Scene {
  constructor() { super('Preload'); }
  create() {
    createTextures(this);
    this.scene.start('Menu');
    this.registry.get('app').ready();
  }
}
