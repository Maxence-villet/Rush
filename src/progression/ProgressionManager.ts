import { CHALLENGES, Challenge } from './challenges';

const STORAGE_KEY = 'rush_progression';

export interface BallDefinition {
    id: string;
    name: string;
    color: number;
    unlockRank: number;
    cost: number;
}

export interface RoadDefinition {
    id: string;
    name: string;
    hue: number;
    unlockRank: number;
    cost: number;
}

export const BALLS: BallDefinition[] = [
    { id: 'default', name: 'Classic White', color: 0xf7efed, unlockRank: 1, cost: 0 },
    { id: 'magenta', name: 'Magenta Pulse', color: 0xff00ff, unlockRank: 5, cost: 100 },
    { id: 'orange', name: 'Solar Flare', color: 0xff8800, unlockRank: 10, cost: 250 },
    { id: 'green', name: 'Toxic Green', color: 0x00ff00, unlockRank: 15, cost: 500 },
    { id: 'purple', name: 'Void Purple', color: 0x8800ff, unlockRank: 20, cost: 800 },
    { id: 'white', name: 'Pure Light', color: 0xffffff, unlockRank: 30, cost: 1500 },
];

export const ROADS: RoadDefinition[] = [
    { id: 'rainbow', name: 'Rainbow Road', hue: 0, unlockRank: 1, cost: 0 },
    { id: 'blue', name: 'Deep Blue', hue: 0.6, unlockRank: 3, cost: 50 },
    { id: 'red', name: 'Crimson Rush', hue: 0.0, unlockRank: 7, cost: 150 },
    { id: 'green', name: 'Emerald Path', hue: 0.3, unlockRank: 12, cost: 300 },
    { id: 'purple', name: 'Neon Dusk', hue: 0.75, unlockRank: 18, cost: 500 },
    { id: 'gold', name: 'Golden Hour', hue: 0.12, unlockRank: 25, cost: 1000 },
];

interface ProgressionData {
    totalXP: number;
    rank: number;
    gems: number;
    highScore: number;
    unlockedBalls: string[];
    unlockedRoads: string[];
    selectedBall: string;
    selectedRoad: string;
    challengesCompleted: number[];
    challengeProgress: { [key: number]: number };
}

export class ProgressionManager {
    public data: ProgressionData;

    constructor() {
        this.data = this.load();
    }

    private load(): ProgressionData {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
            return JSON.parse(stored);
        }
        return {
            totalXP: 0,
            rank: 1,
            gems: 0,
            highScore: 0,
            unlockedBalls: ['default'],
            unlockedRoads: ['rainbow'],
            selectedBall: 'default',
            selectedRoad: 'rainbow',
            challengesCompleted: [],
            challengeProgress: {},
        };
    }

    public save() {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    }

    public addXP(amount: number) {
        this.data.totalXP += amount;
        this.updateRank();
        this.save();
    }

    private updateRank() {
        this.data.rank = Math.floor(this.data.totalXP / 100) + 1;
    }

    public addGems(amount: number) {
        this.data.gems += amount;
        this.save();
    }

    public setHighScore(score: number) {
        if (score > this.data.highScore) {
            this.data.highScore = score;
            this.save();
        }
    }

    public getHighScore(): number {
        return this.data.highScore;
    }

    public getRank(): number {
        return this.data.rank;
    }

    public getTotalXP(): number {
        return this.data.totalXP;
    }

    public getGems(): number {
        return this.data.gems;
    }

    public getSelectedBall(): BallDefinition {
        return BALLS.find(b => b.id === this.data.selectedBall) || BALLS[0];
    }

    public getSelectedRoad(): RoadDefinition {
        return ROADS.find(r => r.id === this.data.selectedRoad) || ROADS[0];
    }

    public unlockBall(id: string) {
        if (!this.data.unlockedBalls.includes(id)) {
            this.data.unlockedBalls.push(id);
            this.save();
        }
    }

    public unlockRoad(id: string) {
        if (!this.data.unlockedRoads.includes(id)) {
            this.data.unlockedRoads.push(id);
            this.save();
        }
    }

    public checkChallengeCompletion(type: Challenge['type'], value: number) {
        let completedAny = false;
        for (const challenge of CHALLENGES) {
            if (this.data.challengesCompleted.includes(challenge.id)) continue;
            if (challenge.type === type && value >= challenge.target) {
                this.data.challengesCompleted.push(challenge.id);
                this.addXP(50);
                completedAny = true;
            }
        }
        if (completedAny) this.save();
    }

    public getNextChallenge(): Challenge | null {
        return CHALLENGES.find(c => !this.data.challengesCompleted.includes(c.id)) || null;
    }
}
