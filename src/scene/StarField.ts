import * as THREE from 'three';
import { randomRange } from '../utils/math';

export class StarField {
    public group: THREE.Group;
    private stars: THREE.Points;

    constructor(scene: THREE.Scene, count = 3000, radius = 800) {
        this.group = new THREE.Group();
        scene.add(this.group);

        const positions = new Float32Array(count * 3);
        for (let i = 0; i < count; i++) {
            // Distribution sphérique uniforme
            const theta = randomRange(0, Math.PI * 2);
            const phi = Math.acos(randomRange(-1, 1));
            const r = radius * Math.cbrt(Math.random());
            positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
            positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
            positions[i * 3 + 2] = r * Math.cos(phi);
        }

        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

        const material = new THREE.PointsMaterial({
            color: 0xffffff,
            size: 0.8,
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
        });

        this.stars = new THREE.Points(geometry, material);
        this.group.add(this.stars);
    }

    // Optionnel : vous pouvez ajouter un léger décalage de parallaxe
    public update(_cameraPosition: THREE.Vector3) {
        // Exemple de parallaxe : déplacer légèrement le groupe en fonction de la caméra
        // this.group.position.set(cameraPosition.x * 0.1, cameraPosition.y * 0.1, cameraPosition.z * 0.1);
    }
}
