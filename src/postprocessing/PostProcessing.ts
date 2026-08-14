import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { BLOOM_STRENGTH, BLOOM_RADIUS, BLOOM_THRESHOLD } from '../utils/constants';

export class PostProcessing {
    private composer: EffectComposer;

    constructor(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera) {
        this.composer = new EffectComposer(renderer);
        this.composer.addPass(new RenderPass(scene, camera));

        const bloomPass = new UnrealBloomPass(
            new THREE.Vector2(window.innerWidth, window.innerHeight),
            0.2,      // strength très faible
            0.5,      // radius
            0.9       // threshold élevé pour ne flouter que les très hautes lumières
        );
        this.composer.addPass(bloomPass);
    }

    public render() {
        this.composer.render();
    }

    public resize(width: number, height: number) {
        this.composer.setSize(width, height);
    }
}
