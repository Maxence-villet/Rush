import * as THREE from 'three';

export interface TrackSegmentData {
    startPos: THREE.Vector3;
    endPos: THREE.Vector3;
    startQuat: THREE.Quaternion;
    endQuat: THREE.Quaternion;
    length: number;
    cumulativeStartDistance: number;
    mesh: THREE.Mesh | null;
}
