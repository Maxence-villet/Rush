import * as THREE from 'three';

export function hslToHex(h: number, s: number, l: number): number {
    return new THREE.Color().setHSL(h, s, l).getHex();
}

export function getRainbowColor(t: number): number {
    // t in [0,1), cycles hue
    const hue = (t % 1 + 1) % 1;
    return hslToHex(hue, 1.0, 0.5);
}
