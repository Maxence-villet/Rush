import * as THREE from 'three';
import { Player } from '../player/Player';
import { TrackSystem } from '../track/TrackSystem';
import { CAMERA_DISTANCE_BEHIND, CAMERA_HEIGHT_ABOVE, CAMERA_LOOK_AHEAD } from '../utils/constants';

const CAMERA_SMOOTHING_SPEED = 5;

export class CameraController {
    private camera: THREE.PerspectiveCamera;
    private player: Player;
    private track: TrackSystem;

    private currentPosition: THREE.Vector3;
    private currentLookAt: THREE.Vector3;
    private currentUp: THREE.Vector3;

    constructor(camera: THREE.PerspectiveCamera, player: Player, track: TrackSystem) {
        this.camera = camera;
        this.player = player;
        this.track = track;

        this.currentPosition = camera.position.clone();
        this.currentLookAt = new THREE.Vector3(0, 0, 0);
        this.currentUp = camera.up.clone();
    }

    public update(deltaTime: number) {
        const playerPos = this.player.mesh.position;
        const { quaternion } = this.track.getPoseAtDistance(this.player.distance);

        const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(quaternion);
        const up = new THREE.Vector3(0, 1, 0).applyQuaternion(quaternion);

        const targetPosition = playerPos.clone()
            .add(forward.clone().multiplyScalar(-CAMERA_DISTANCE_BEHIND))
            .add(up.clone().multiplyScalar(CAMERA_HEIGHT_ABOVE));

        const targetLookAt = playerPos.clone().add(forward.clone().multiplyScalar(CAMERA_LOOK_AHEAD));

        const smoothFactor = 1 - Math.exp(-CAMERA_SMOOTHING_SPEED * deltaTime);

        this.currentPosition.lerp(targetPosition, smoothFactor);
        this.currentLookAt.lerp(targetLookAt, smoothFactor);
        this.currentUp.lerp(up, smoothFactor).normalize();

        this.camera.position.copy(this.currentPosition);
        this.camera.up.copy(this.currentUp);
        this.camera.lookAt(this.currentLookAt);
    }
}
