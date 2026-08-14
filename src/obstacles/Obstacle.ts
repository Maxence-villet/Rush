import * as THREE from 'three';
import { TrackSystem } from '../track/TrackSystem';
import { LANE_OFFSET } from '../utils/constants';

export class Obstacle {
    public mesh: THREE.Mesh;
    public distance: number;
    public lane: number;
    public length: number = 2;
    public width: number = 1.5;
    public height: number = 2;
    public passed: boolean = false;

    constructor(scene: THREE.Scene, distance: number, lane: number, track: TrackSystem) {
        this.distance = distance;
        this.lane = lane;

        const geometry = new THREE.BoxGeometry(this.width, this.height, this.length);
        const material = new THREE.MeshStandardMaterial({
            color: 0x5a7a9a,
            roughness: 0.5,
            metalness: 0.8,
        });
        this.mesh = new THREE.Mesh(geometry, material);
        scene.add(this.mesh);

        const pos = track.getLanePosition(distance, lane * LANE_OFFSET);
        const quat = track.getPoseAtDistance(distance).quaternion;
        this.mesh.position.copy(pos);
        this.mesh.quaternion.copy(quat);
    }

    public update(track: TrackSystem) {
        const pos = track.getLanePosition(this.distance, this.lane * LANE_OFFSET);
        const quat = track.getPoseAtDistance(this.distance).quaternion;
        this.mesh.position.copy(pos);
        this.mesh.quaternion.copy(quat);
    }

    public checkCollision(playerDistance: number, playerLane: number): boolean {
        if (this.passed) return false;
        const halfLength = this.length / 2;
        const distDiff = playerDistance - this.distance;
        if (Math.abs(distDiff) < halfLength && playerLane === this.lane) {
            return true;
        }
        return false;
    }

    public checkPassed(playerDistance: number): boolean {
        if (!this.passed && playerDistance > this.distance + this.length / 2) {
            this.passed = true;
            return true;
        }
        return false;
    }
}
