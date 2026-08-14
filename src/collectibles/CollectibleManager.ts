import * as THREE from 'three';
import { TrackSystem } from '../track/TrackSystem';
import { LANE_OFFSET } from '../utils/constants';
import { randomRange } from '../utils/math';

export class Gem {
    public mesh: THREE.Mesh;
    public distance: number;
    public lane: number;
    public collected: boolean = false;

    constructor(scene: THREE.Scene, distance: number, lane: number, track: TrackSystem) {
        this.distance = distance;
        this.lane = lane;

        const geometry = new THREE.OctahedronGeometry(0.4);
        const material = new THREE.MeshStandardMaterial({
            color: 0x1e3a5f,         // bleu foncé sobre
            roughness: 0.4,
            metalness: 0.7,
        });
        this.mesh = new THREE.Mesh(geometry, material);
        scene.add(this.mesh);

        const pos = track.getLanePosition(distance, lane * LANE_OFFSET);
        pos.y += 1;
        this.mesh.position.copy(pos);
        this.mesh.quaternion.copy(track.getPoseAtDistance(distance).quaternion);
    }

    public update(track: TrackSystem) {
        if (this.collected) return;
        const pos = track.getLanePosition(this.distance, this.lane * LANE_OFFSET);
        pos.y += 1 + Math.sin(performance.now() * 0.003 + this.distance) * 0.2;
        this.mesh.position.copy(pos);
        this.mesh.rotation.y += 0.02;
    }

    public checkCollection(playerDistance: number, playerLane: number): boolean {
        if (this.collected) return false;
        const distDiff = Math.abs(playerDistance - this.distance);
        if (distDiff < 0.8 && playerLane === this.lane) {
            this.collected = true;
            return true;
        }
        return false;
    }
}

export class CollectibleManager {
    private gems: Gem[] = [];
    private scene: THREE.Scene;
    private track: TrackSystem;
    private nextSpawnDistance: number = 20;

    constructor(scene: THREE.Scene, track: TrackSystem) {
        this.scene = scene;
        this.track = track;
    }

    public update(playerDistance: number) {
        this.gems = this.gems.filter(gem => {
            if (gem.collected || gem.distance < playerDistance - 20) {
                if (gem.mesh.parent) this.scene.remove(gem.mesh);
                return false;
            }
            gem.update(this.track);
            return true;
        });

        const maxTrackDistance = this.track.getMaxDistance();
        const spawnMargin = 10;
        while (this.nextSpawnDistance < playerDistance + 80) {
            if (this.nextSpawnDistance > maxTrackDistance - spawnMargin) {
                break;
            }
            if (Math.random() < 0.4) {
                const lane = Math.random() < 0.5 ? -1 : 1;
                const gem = new Gem(this.scene, this.nextSpawnDistance, lane, this.track);
                this.gems.push(gem);
            }
            this.nextSpawnDistance += randomRange(8, 15);
        }
    }

    public checkCollection(playerDistance: number, playerLane: number): number {
        let collected = 0;
        for (const gem of this.gems) {
            if (gem.checkCollection(playerDistance, playerLane)) {
                collected++;
                if (gem.mesh.parent) this.scene.remove(gem.mesh);
            }
        }
        return collected;
    }

    public reset() {
        for (const gem of this.gems) {
            if (gem.mesh.parent) this.scene.remove(gem.mesh);
        }
        this.gems = [];
        this.nextSpawnDistance = 20;
    }
}
