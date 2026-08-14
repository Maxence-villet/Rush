import * as THREE from 'three';
import { TrackSystem } from '../track/TrackSystem';
import { BALL_RADIUS, LANE_OFFSET } from '../utils/constants';
import { lerp, clamp } from '../utils/math';

export class Player {
    public mesh: THREE.Mesh;
    public distance: number = 0;
    public lane: number = 1; // 1 = right, -1 = left
    public currentLaneOffset: number = LANE_OFFSET;
    public targetLaneOffset: number = LANE_OFFSET;
    private laneSwitchSpeed = 8;
    public alive: boolean = true;

    private trail: THREE.Points;
    private trailPositions: THREE.Vector3[] = [];
    private readonly trailLength = 20;

    constructor(scene: THREE.Scene) {
        const geometry = new THREE.SphereGeometry(BALL_RADIUS, 32, 32);
        const material = new THREE.MeshStandardMaterial({
            color: 0xF7EFED,
            roughness: 0.3,
            metalness: 0.6,
        });
        this.mesh = new THREE.Mesh(geometry, material);
        scene.add(this.mesh);

        const trailGeo = new THREE.BufferGeometry();
        const trailMat = new THREE.PointsMaterial({
            color: 0xf7efed,   // blanc crème
            size: 0.2,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            transparent: true,
        });
        this.trail = new THREE.Points(trailGeo, trailMat);
        scene.add(this.trail);
    }

    public update(deltaTime: number, track: TrackSystem) {
        if (!this.alive) return;

        this.currentLaneOffset = lerp(this.currentLaneOffset, this.targetLaneOffset, clamp(this.laneSwitchSpeed * deltaTime, 0, 1));

        const worldPos = track.getLanePosition(this.distance, this.currentLaneOffset);
        worldPos.y += BALL_RADIUS;
        this.mesh.position.copy(worldPos);


        const { quaternion } = track.getPoseAtDistance(this.distance);
        this.mesh.quaternion.copy(quaternion);

        this.trailPositions.push(worldPos.clone());
        if (this.trailPositions.length > this.trailLength) {
            this.trailPositions.shift();
        }
        const trailGeo = this.trail.geometry as THREE.BufferGeometry;
        const positions = new Float32Array(this.trailPositions.length * 3);
        this.trailPositions.forEach((pos, i) => {
            positions[i * 3] = pos.x;
            positions[i * 3 + 1] = pos.y;
            positions[i * 3 + 2] = pos.z;
        });
        trailGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        trailGeo.setDrawRange(0, this.trailPositions.length);
    }

    public switchLane() {
        if (!this.alive) return;
        this.lane = -this.lane;
        this.targetLaneOffset = this.lane * LANE_OFFSET;
    }

    public reset() {
        this.distance = 0;
        this.lane = 1;
        this.currentLaneOffset = LANE_OFFSET;
        this.targetLaneOffset = LANE_OFFSET;
        this.alive = true;
        this.trailPositions = [];
    }

    public setColor(color: number) {
        (this.mesh.material as THREE.MeshStandardMaterial).emissive.set(color);
        (this.trail.material as THREE.PointsMaterial).color.set(color);
    }
}
