export interface Challenge {
    id: number;
    description: string;
    type: 'score' | 'gems' | 'lanes' | 'time' | 'distance';
    target: number;
}

export const CHALLENGES: Challenge[] = [
    { id: 1, description: "Reach score 50", type: 'score', target: 50 },
    { id: 2, description: "Collect 10 gems in one run", type: 'gems', target: 10 },
    { id: 3, description: "Switch lanes 30 times in one run", type: 'lanes', target: 30 },
    { id: 4, description: "Survive 60 seconds", type: 'time', target: 60 },
    { id: 5, description: "Travel 1000 units", type: 'distance', target: 1000 },
    { id: 6, description: "Reach score 100", type: 'score', target: 100 },
    { id: 7, description: "Collect 25 gems in one run", type: 'gems', target: 25 },
    { id: 8, description: "Switch lanes 50 times in one run", type: 'lanes', target: 50 },
    { id: 9, description: "Survive 120 seconds", type: 'time', target: 120 },
    { id: 10, description: "Travel 2000 units", type: 'distance', target: 2000 },
    { id: 11, description: "Reach score 200", type: 'score', target: 200 },
    { id: 12, description: "Collect 50 gems in one run", type: 'gems', target: 50 },
    { id: 13, description: "Switch lanes 80 times in one run", type: 'lanes', target: 80 },
    { id: 14, description: "Survive 180 seconds", type: 'time', target: 180 },
    { id: 15, description: "Travel 5000 units", type: 'distance', target: 5000 },
    // ... add more to reach 100
    { id: 16, description: "Reach score 300", type: 'score', target: 300 },
    { id: 17, description: "Collect 75 gems in one run", type: 'gems', target: 75 },
    { id: 18, description: "Switch lanes 100 times in one run", type: 'lanes', target: 100 },
    { id: 19, description: "Survive 240 seconds", type: 'time', target: 240 },
    { id: 20, description: "Travel 10000 units", type: 'distance', target: 10000 },
    // Fill rest with increasing targets
    { id: 21, description: "Reach score 400", type: 'score', target: 400 },
    { id: 22, description: "Collect 100 gems in one run", type: 'gems', target: 100 },
    { id: 23, description: "Switch lanes 150 times in one run", type: 'lanes', target: 150 },
    { id: 24, description: "Survive 300 seconds", type: 'time', target: 300 },
    { id: 25, description: "Travel 20000 units", type: 'distance', target: 20000 },
    // Continue pattern up to 100 (we'll generate a few more)
    { id: 26, description: "Reach score 500", type: 'score', target: 500 },
    { id: 27, description: "Collect 150 gems in one run", type: 'gems', target: 150 },
    { id: 28, description: "Switch lanes 200 times in one run", type: 'lanes', target: 200 },
    { id: 29, description: "Survive 360 seconds", type: 'time', target: 360 },
    { id: 30, description: "Travel 50000 units", type: 'distance', target: 50000 },
    // We'll add a loop to fill up to 100
    ...Array.from({ length: 70 }, (_, i) => {
        const id = 31 + i;
        const type = ['score', 'gems', 'lanes', 'time', 'distance'][i % 5] as Challenge['type'];
        const baseTarget = [600, 200, 250, 420, 100000][i % 5];
        const increment = Math.floor(i / 5) * [100, 50, 50, 60, 50000][i % 5];
        return {
            id,
            description: `${type.charAt(0).toUpperCase() + type.slice(1)} ${baseTarget + increment}`,
            type,
            target: baseTarget + increment,
        };
    })
];
