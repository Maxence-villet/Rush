import * as THREE from 'three';
import { Obstacle } from './Obstacle';
import { TrackSystem } from '../track/TrackSystem';
import { OBSTACLE_SPAWN_DISTANCE, OBSTACLE_SPAWN_GAP } from '../utils/constants';
import { randomInt } from '../utils/math';

export class ObstacleManager {
    private obstacles: Obstacle[] = [];
    private scene: THREE.Scene;
    private track: TrackSystem;
    private nextSpawnDistance: number;
    private spawnDistanceAhead: number = 80;

    constructor(scene: THREE.Scene, track: TrackSystem) {
        this.scene = scene;
        this.track = track;
        this.nextSpawnDistance = OBSTACLE_SPAWN_DISTANCE;
    }

    public update(playerDistance: number) {
        this.obstacles = this.obstacles.filter(obs => {
            if (obs.distance + obs.length < playerDistance - 30) {
                this.scene.remove(obs.mesh);
                return false;
            }
            obs.update(this.track);
            return true;
        });

        const maxTrackDistance = this.track.getMaxDistance();
        const spawnMargin = 10;
        while (this.nextSpawnDistance < playerDistance + this.spawnDistanceAhead) {
            if (this.nextSpawnDistance > maxTrackDistance - spawnMargin) {
                break; // la piste n'est pas encore prête, on attend
            }
            this.spawnObstacle(this.nextSpawnDistance);
            this.nextSpawnDistance += OBSTACLE_SPAWN_GAP + randomInt(0, 5);
        }
    }

    private spawnObstacle(distance: number) {
        const lane = Math.random() < 0.5 ? -1 : 1;
        const obstacle = new Obstacle(this.scene, distance, lane, this.track);
        this.obstacles.push(obstacle);
    }

    public checkCollisions(playerDistance: number, playerLane: number): boolean {
        for (const obs of this.obstacles) {
            if (obs.checkCollision(playerDistance, playerLane)) {
                return true;
            }
        }
        return false;
    }

    public checkPassed(playerDistance: number): number {
        let count = 0;
        for (const obs of this.obstacles) {
            if (obs.checkPassed(playerDistance)) {
                count++;
            }
        }
        return count;
    }

    public reset() {
        for (const obs of this.obstacles) {
            this.scene.remove(obs.mesh);
        }
        this.obstacles = [];
        this.nextSpawnDistance = OBSTACLE_SPAWN_DISTANCE;
    }
}
