import * as THREE from 'three';
import { TRACK_WIDTH, TRACK_SEGMENT_STEP } from '../utils/constants';
import { randomRange } from '../utils/math';

interface PathPoint {
    position: THREE.Vector3;
    quaternion: THREE.Quaternion;
    distance: number;
}

export class TrackSystem {
    public group: THREE.Group;
    private trackMesh: THREE.Mesh;
    private leftEdgeLine: THREE.Line;
    private rightEdgeLine: THREE.Line;
    private trackGeometry: THREE.BufferGeometry;
    private leftEdgeGeometry: THREE.BufferGeometry;
    private rightEdgeGeometry: THREE.BufferGeometry;
    private trackMaterial: THREE.MeshStandardMaterial;
    private edgeMaterial: THREE.LineBasicMaterial;

    private pathPoints: PathPoint[] = [];
    private readonly pathAhead = 250;
    private readonly pathBehind = 30;
    private readonly segmentStep = TRACK_SEGMENT_STEP;
    private lastRebuildDistance = 0;

    private maxPoints: number;
    private vertexCount: number;
    private indexCount: number;

    // Vecteurs temporaires réutilisables
    private tempForward: THREE.Vector3;
    private tempRight: THREE.Vector3;

    constructor(scene: THREE.Scene, baseHue: number = 0) {
        // Le paramètre baseHue est conservé pour compatibilité mais n'est plus utilisé
        this.group = new THREE.Group();
        scene.add(this.group);

        // Matériau du sol : noir métallique
        this.trackMaterial = new THREE.MeshStandardMaterial({
            color: 0x1a1a1a,
            roughness: 0.35,
            metalness: 0.9,
            side: THREE.DoubleSide,
        });

        // Bords : gris sombre discret
        this.edgeMaterial = new THREE.LineBasicMaterial({
            color: 0x333333,
        });

        const totalLength = this.pathAhead + this.pathBehind;
        this.maxPoints = Math.ceil(totalLength / this.segmentStep) + 20;
        this.vertexCount = this.maxPoints * 2;
        this.indexCount = (this.maxPoints - 1) * 6;

        // Géométrie de la piste
        this.trackGeometry = new THREE.BufferGeometry();
        const positions = new Float32Array(this.vertexCount * 3);
        const indices = new Uint32Array(this.indexCount);
        this.trackGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        this.trackGeometry.setIndex(new THREE.BufferAttribute(indices, 1));

        // Remplissage des indices une seule fois
        for (let i = 0; i < this.maxPoints - 1; i++) {
            const base = i * 6;
            const v0 = i * 2;
            const v1 = i * 2 + 1;
            const v2 = (i + 1) * 2;
            const v3 = (i + 1) * 2 + 1;
            indices[base] = v0;
            indices[base + 1] = v2;
            indices[base + 2] = v1;
            indices[base + 3] = v1;
            indices[base + 4] = v2;
            indices[base + 5] = v3;
        }

        this.trackGeometry.setDrawRange(0, 0);
        this.trackMesh = new THREE.Mesh(this.trackGeometry, this.trackMaterial);
        this.trackMesh.frustumCulled = false;
        this.group.add(this.trackMesh);

        // Lignes des bords
        this.leftEdgeGeometry = new THREE.BufferGeometry();
        this.rightEdgeGeometry = new THREE.BufferGeometry();
        const leftPositions = new Float32Array(this.maxPoints * 3);
        const rightPositions = new Float32Array(this.maxPoints * 3);
        this.leftEdgeGeometry.setAttribute('position', new THREE.BufferAttribute(leftPositions, 3));
        this.rightEdgeGeometry.setAttribute('position', new THREE.BufferAttribute(rightPositions, 3));
        this.leftEdgeGeometry.setDrawRange(0, 0);
        this.rightEdgeGeometry.setDrawRange(0, 0);
        this.leftEdgeLine = new THREE.Line(this.leftEdgeGeometry, this.edgeMaterial);
        this.rightEdgeLine = new THREE.Line(this.rightEdgeGeometry, this.edgeMaterial);
        this.leftEdgeLine.frustumCulled = false;
        this.rightEdgeLine.frustumCulled = false;
        this.group.add(this.leftEdgeLine);
        this.group.add(this.rightEdgeLine);

        this.tempForward = new THREE.Vector3();
        this.tempRight = new THREE.Vector3();

        this.generateInitialPath();
        this.rebuildGeometry();
    }

    private generateInitialPath() {
        let position = new THREE.Vector3(0, 0, 0);
        let quaternion = new THREE.Quaternion();
        this.pathPoints = [];

        const startDistance = -this.pathBehind;
        const endDistance = this.pathAhead;
        this.pathPoints.push({ position: position.clone(), quaternion: quaternion.clone(), distance: startDistance });

        for (let d = startDistance + this.segmentStep; d <= endDistance; d += this.segmentStep) {
            const prev = this.pathPoints[this.pathPoints.length - 1];
            this.addNextPoint(prev, d);
        }
    }

    private addNextPoint(prev: PathPoint, distance: number) {
        const yaw = randomRange(-0.05, 0.05);
        const pitch = randomRange(-0.04, 0.04);
        const roll = randomRange(-0.03, 0.03);

        this.tempForward.set(0, 0, -1).applyQuaternion(prev.quaternion);
        const newPos = prev.position.clone().add(this.tempForward.multiplyScalar(this.segmentStep));

        const deltaQuat = new THREE.Quaternion();
        deltaQuat.setFromEuler(new THREE.Euler(pitch, yaw, roll));
        const newQuat = prev.quaternion.clone().multiply(deltaQuat);

        this.pathPoints.push({
            position: newPos,
            quaternion: newQuat,
            distance: distance,
        });
    }

    public getMaxDistance(): number {
        if (this.pathPoints.length === 0) return 0;
        return this.pathPoints[this.pathPoints.length - 1].distance;
    }

    public update(playerDistance: number) {
        // Suppression des points trop en arrière
        while (this.pathPoints.length > 0 && this.pathPoints[0].distance < playerDistance - this.pathBehind) {
            this.pathPoints.shift();
        }

        // Ajout de nouveaux points à l'avant
        let lastPoint = this.pathPoints[this.pathPoints.length - 1];
        let nextDistance = lastPoint.distance + this.segmentStep;
        while (nextDistance < playerDistance + this.pathAhead) {
            this.addNextPoint(lastPoint, nextDistance);
            lastPoint = this.pathPoints[this.pathPoints.length - 1];
            nextDistance += this.segmentStep;
        }

        // Reconstruction si nécessaire
        if (Math.abs(playerDistance - this.lastRebuildDistance) >= this.segmentStep) {
            this.rebuildGeometry();
            this.lastRebuildDistance = playerDistance;
        }
    }

    private rebuildGeometry() {
        const positionsAttr = this.trackGeometry.getAttribute('position') as THREE.BufferAttribute;
        const leftPosAttr = this.leftEdgeGeometry.getAttribute('position') as THREE.BufferAttribute;
        const rightPosAttr = this.rightEdgeGeometry.getAttribute('position') as THREE.BufferAttribute;

        const halfWidth = TRACK_WIDTH / 2;
        const count = this.pathPoints.length;

        for (let i = 0; i < count; i++) {
            const point = this.pathPoints[i];
            this.tempRight.set(1, 0, 0).applyQuaternion(point.quaternion);

            const leftX = point.position.x - this.tempRight.x * halfWidth;
            const leftY = point.position.y - this.tempRight.y * halfWidth;
            const leftZ = point.position.z - this.tempRight.z * halfWidth;
            const rightX = point.position.x + this.tempRight.x * halfWidth;
            const rightY = point.position.y + this.tempRight.y * halfWidth;
            const rightZ = point.position.z + this.tempRight.z * halfWidth;

            positionsAttr.setXYZ(i * 2, leftX, leftY, leftZ);
            positionsAttr.setXYZ(i * 2 + 1, rightX, rightY, rightZ);
            leftPosAttr.setXYZ(i, leftX, leftY, leftZ);
            rightPosAttr.setXYZ(i, rightX, rightY, rightZ);
        }

        this.trackGeometry.setDrawRange(0, (count - 1) * 6);
        this.leftEdgeGeometry.setDrawRange(0, count);
        this.rightEdgeGeometry.setDrawRange(0, count);

        positionsAttr.needsUpdate = true;
        leftPosAttr.needsUpdate = true;
        rightPosAttr.needsUpdate = true;
    }

    public getPoseAtDistance(distance: number): { position: THREE.Vector3; quaternion: THREE.Quaternion } {
        if (this.pathPoints.length === 0) {
            return { position: new THREE.Vector3(), quaternion: new THREE.Quaternion() };
        }

        for (let i = 0; i < this.pathPoints.length - 1; i++) {
            const p0 = this.pathPoints[i];
            const p1 = this.pathPoints[i + 1];
            if (distance >= p0.distance && distance <= p1.distance) {
                const t = (distance - p0.distance) / (p1.distance - p0.distance);
                const position = new THREE.Vector3().lerpVectors(p0.position, p1.position, t);
                const quaternion = new THREE.Quaternion().slerpQuaternions(p0.quaternion, p1.quaternion, t);
                return { position, quaternion };
            }
        }

        if (distance < this.pathPoints[0].distance) {
            const p = this.pathPoints[0];
            return { position: p.position.clone(), quaternion: p.quaternion.clone() };
        } else {
            const p = this.pathPoints[this.pathPoints.length - 1];
            return { position: p.position.clone(), quaternion: p.quaternion.clone() };
        }
    }

    public getLanePosition(distance: number, laneOffset: number): THREE.Vector3 {
        const { position, quaternion } = this.getPoseAtDistance(distance);
        this.tempRight.set(1, 0, 0).applyQuaternion(quaternion);
        return position.clone().add(this.tempRight.multiplyScalar(laneOffset));
    }
}
