import * as THREE from 'three';
import { randomRange } from '../utils/math';

interface ShootingStar {
    group: THREE.Group;
    head: THREE.Mesh;
    trail: THREE.Mesh;
    velocity: THREE.Vector3;
    life: number;
    maxLife: number;
    active: boolean;
}

export class ShootingStars {
    public group: THREE.Group;
    private stars: ShootingStar[] = [];
    private maxStars = 30;
    private spawnTimer = 0;
    private spawnInterval = 0.4; // secondes entre apparitions

    constructor(scene: THREE.Scene) {
        this.group = new THREE.Group();
        scene.add(this.group);

        const headGeometry = new THREE.SphereGeometry(0.3, 8, 8);
        const headMaterial = new THREE.MeshBasicMaterial({
            color: 0xffffff,
            transparent: true,
            opacity: 1,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
        });

        const trailGeometry = new THREE.CylinderGeometry(0.08, 0.08, 10, 6);
        const trailMaterial = new THREE.MeshBasicMaterial({
            color: 0xffffff,
            transparent: true,
            opacity: 0.6,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
        });

        for (let i = 0; i < this.maxStars; i++) {
            const head = new THREE.Mesh(headGeometry, headMaterial.clone());
            const trail = new THREE.Mesh(trailGeometry, trailMaterial.clone());
            const group = new THREE.Group();
            group.add(head);
            group.add(trail);
            group.visible = false;
            this.group.add(group);

            this.stars.push({
                group,
                head,
                trail,
                velocity: new THREE.Vector3(),
                life: 0,
                maxLife: 1,
                active: false,
            });
        }
    }

    public update(deltaTime: number, cameraPosition: THREE.Vector3) {
        this.spawnTimer += deltaTime;

        while (this.spawnTimer >= this.spawnInterval) {
            this.spawnTimer -= this.spawnInterval;
            this.spawnStar(cameraPosition);
        }

        for (const star of this.stars) {
            if (!star.active) continue;

            star.life += deltaTime;
            if (star.life >= star.maxLife) {
                star.active = false;
                star.group.visible = false;
                continue;
            }

            star.group.position.add(star.velocity.clone().multiplyScalar(deltaTime));

            star.trail.quaternion.setFromUnitVectors(
                new THREE.Vector3(0, 1, 0),
                star.velocity.clone().normalize()
            );

            const fade = 1 - star.life / star.maxLife;
            (star.head.material as THREE.MeshBasicMaterial).opacity = fade;
            (star.trail.material as THREE.MeshBasicMaterial).opacity = fade * 0.6;
        }
    }

    private spawnStar(cameraPosition: THREE.Vector3) {
        const star = this.stars.find(s => !s.active);
        if (!star) return;

        star.active = true;
        star.life = 0;
        star.maxLife = randomRange(0.5, 1.2);

        // Position de départ aléatoire dans un grand volume autour de la caméra
        const angle = randomRange(0, Math.PI * 2);
        const distance = randomRange(40, 200);
        const height = randomRange(5, 120);
        star.group.position.set(
            cameraPosition.x + Math.cos(angle) * distance,
            cameraPosition.y + height,
            cameraPosition.z + Math.sin(angle) * distance
        );

        // Direction aléatoire uniforme sur une sphère
        const theta = randomRange(0, Math.PI * 2);
        const phi = Math.acos(randomRange(-1, 1));
        const dir = new THREE.Vector3(
            Math.sin(phi) * Math.cos(theta),
            Math.sin(phi) * Math.sin(theta),
            Math.cos(phi)
        );

        const speed = randomRange(300, 700);
        star.velocity.copy(dir.multiplyScalar(speed));

        star.trail.quaternion.setFromUnitVectors(
            new THREE.Vector3(0, 1, 0),
            star.velocity.clone().normalize()
        );

        (star.head.material as THREE.MeshBasicMaterial).opacity = 1;
        (star.trail.material as THREE.MeshBasicMaterial).opacity = 0.6;

        star.group.visible = true;
    }
}
