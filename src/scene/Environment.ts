import * as THREE from 'three';

export class Environment {
    constructor(scene: THREE.Scene) {
        scene.background = new THREE.Color(0x000000);
        const ambient = new THREE.AmbientLight(0x404040, 0.5);
        scene.add(ambient);

        const dirLight = new THREE.DirectionalLight(0xffffff, 1.5);
        dirLight.position.set(5, 10, 5);
        scene.add(dirLight);

        const pointLight = new THREE.PointLight(0x00ffff, 1, 30);
        pointLight.position.set(0, 5, 0);
        scene.add(pointLight);
    }
}
