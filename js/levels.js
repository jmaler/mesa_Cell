/**
 * Levels - Level definitions for Cell Conveyor
 * MVP: World 1 (Energy) - 4 levels
 */

const Levels = (function() {
    'use strict';

    /**
     * World definitions
     */
    const Worlds = {
        1: {
            id: 1,
            name: { en: 'Energy', cs: 'Energie' },
            theme: 'Cellular respiration',
            description: { en: 'Learn basic building and routing', cs: 'Naucte se zakladni staveni a smerovani' },
            color: '#ff8800',
            unlockRequirement: null // Always unlocked
        },
        2: {
            id: 2,
            name: { en: 'Proteins', cs: 'Proteiny' },
            theme: 'Protein synthesis',
            description: { en: 'Managing dual resource economy', cs: 'Sprava dvoji ekonomiky' },
            color: '#9966cc',
            unlockRequirement: { world: 1, levelsCompleted: 4 }
        },
        3: {
            id: 3,
            name: { en: 'Waste', cs: 'Odpad' },
            theme: 'Cellular cleanup',
            description: { en: 'Waste as third constraint', cs: 'Odpad jako treti omezeni' },
            color: '#666655',
            unlockRequirement: { world: 2, levelsCompleted: 3 }
        },
        4: {
            id: 4,
            name: { en: 'Processing', cs: 'Zpracovani' },
            theme: 'Protein folding pipeline',
            description: { en: 'Pipeline bottlenecks', cs: 'Uzka mista v pipeline' },
            color: '#6699cc',
            unlockRequirement: { world: 3, levelsCompleted: 3 }
        },
        5: {
            id: 5,
            name: { en: 'Packaging', cs: 'Baleni' },
            theme: 'Protein modification & export',
            description: { en: 'Investment vs. progress', cs: 'Investice vs. pokrok' },
            color: '#66cc99',
            unlockRequirement: { world: 4, levelsCompleted: 3 }
        },
        6: {
            id: 6,
            name: { en: 'Mastery', cs: 'Mistrovstvi' },
            theme: 'Complete cell simulation',
            description: { en: 'Buffering & mastery', cs: 'Buffering a mistrovstvi' },
            color: '#00ff88',
            unlockRequirement: { world: 5, levelsCompleted: 3 }
        }
    };

    /**
     * Level definitions
     * MVP: Only World 1 levels are fully implemented
     */
    const LevelData = {
        // ============================================
        // WORLD 1: ENERGY FOUNDATION
        // ============================================

        '1-1': {
            id: '1-1',
            world: 1,
            levelNumber: 1,
            name: {
                en: 'First Connection',
                cs: 'Prvni spojeni'
            },
            description: {
                en: 'Connect inputs to the mitochondria',
                cs: 'Pripojte vstupy k mitochondrii'
            },
            grid: { width: 6, height: 6 },
            availableBuildings: ['conveyor'],
            initialSetup: {
                resources: { atp: 0, foldedProteins: 0, waste: 0 },
                ports: [
                    { type: 'glucose', position: { x: 0, y: 2 }, rate: 1 },
                    { type: 'oxygen', position: { x: 2, y: 0 }, rate: 1 }
                ],
                buildings: [
                    // Pre-placed mitochondria in center
                    { type: 'mitochondria', position: { x: 2, y: 2 } }
                ]
            },
            goal: {
                type: 'accumulate',
                resource: 'atp',
                amount: 50
            },
            events: [],
            optimalTime: 40, // seconds
            basePoints: 500
        },

        '1-2': {
            id: '1-2',
            world: 1,
            levelNumber: 2,
            name: {
                en: 'Splitting the Flow',
                cs: 'Rozdeleni toku'
            },
            description: {
                en: 'Use splitters to feed multiple organelles',
                cs: 'Pouzijte rozdelovace k nakrmeni vice organel'
            },
            grid: { width: 6, height: 6 },
            availableBuildings: ['conveyor', 'splitter'],
            initialSetup: {
                resources: { atp: 10, foldedProteins: 0, waste: 0 },
                ports: [
                    { type: 'glucose', position: { x: 0, y: 2 }, rate: 2 },
                    { type: 'oxygen', position: { x: 0, y: 3 }, rate: 2 }
                ],
                buildings: [
                    // Two mitochondria on opposite sides
                    { type: 'mitochondria', position: { x: 1, y: 0 } },
                    { type: 'mitochondria', position: { x: 3, y: 4 } }
                ]
            },
            goal: {
                type: 'accumulate',
                resource: 'atp',
                amount: 100
            },
            events: [],
            optimalTime: 50,
            basePoints: 500
        },

        '1-3': {
            id: '1-3',
            world: 1,
            levelNumber: 3,
            name: {
                en: 'Building Your Powerhouse',
                cs: 'Stavba vasi elektrarny'
            },
            description: {
                en: 'Place your own mitochondria and use mergers',
                cs: 'Umistete vlastni mitochondrii a pouzijte slucovace'
            },
            grid: { width: 8, height: 8 },
            availableBuildings: ['conveyor', 'splitter', 'merger', 'mitochondria'],
            initialSetup: {
                resources: { atp: 30, foldedProteins: 10, waste: 0 },
                ports: [
                    { type: 'glucose', position: { x: 0, y: 2 }, rate: 1.5 },
                    { type: 'glucose', position: { x: 0, y: 5 }, rate: 1.5 },
                    { type: 'oxygen', position: { x: 3, y: 0 }, rate: 1.5 },
                    { type: 'oxygen', position: { x: 6, y: 0 }, rate: 1.5 }
                ],
                buildings: []
            },
            goal: {
                type: 'accumulate',
                resource: 'atp',
                amount: 200
            },
            events: [],
            optimalTime: 90,
            basePoints: 500
        },

        '1-4': {
            id: '1-4',
            world: 1,
            levelNumber: 4,
            name: {
                en: 'Adapting to Change',
                cs: 'Prizpusobeni zmene'
            },
            description: {
                en: 'Events change conditions - plan ahead!',
                cs: 'Udalosti meni podminky - planujte dopredu!'
            },
            grid: { width: 8, height: 8 },
            availableBuildings: ['conveyor', 'splitter', 'merger', 'mitochondria'],
            initialSetup: {
                resources: { atp: 35, foldedProteins: 10, waste: 0 },
                ports: [
                    { type: 'glucose', position: { x: 0, y: 2 }, rate: 1.5 },
                    { type: 'glucose', position: { x: 0, y: 5 }, rate: 1.5 },
                    { type: 'oxygen', position: { x: 3, y: 0 }, rate: 1.5 },
                    { type: 'oxygen', position: { x: 6, y: 0 }, rate: 1.5 }
                ],
                buildings: []
            },
            goal: {
                type: 'accumulate',
                resource: 'atp',
                amount: 300
            },
            events: [
                { type: 'exercise', startTime: 60, duration: 45 },
                { type: 'meal', startTime: 120, duration: 45 }
            ],
            optimalTime: 120,
            basePoints: 500
        }

        // Future worlds will be added here...
    };

    /**
     * Get level by ID
     * @param {string} levelId - Level ID (e.g., '1-1')
     * @returns {Object|null}
     */
    function getLevel(levelId) {
        return LevelData[levelId] || null;
    }

    /**
     * Get all levels for a world
     * @param {number} worldNum - World number
     * @returns {Array<Object>}
     */
    function getLevelsForWorld(worldNum) {
        return Object.values(LevelData)
            .filter(level => level.world === worldNum)
            .sort((a, b) => a.levelNumber - b.levelNumber);
    }

    /**
     * Get world info
     * @param {number} worldNum - World number
     * @returns {Object|null}
     */
    function getWorld(worldNum) {
        return Worlds[worldNum] || null;
    }

    /**
     * Get all worlds
     * @returns {Array<Object>}
     */
    function getAllWorlds() {
        return Object.values(Worlds);
    }

    /**
     * Check if a world is unlocked
     * @param {number} worldNum - World number
     * @param {Object} progress - Player progress object
     * @returns {boolean}
     */
    function isWorldUnlocked(worldNum, progress) {
        const world = Worlds[worldNum];
        if (!world) return false;

        // World 1 is always unlocked
        if (!world.unlockRequirement) return true;

        const req = world.unlockRequirement;
        const prevWorldLevels = getLevelsForWorld(req.world);

        let completedCount = 0;
        for (const level of prevWorldLevels) {
            if (progress.levelStars && progress.levelStars[level.id] > 0) {
                completedCount++;
            }
        }

        return completedCount >= req.levelsCompleted;
    }

    /**
     * Check if a level is unlocked
     * @param {string} levelId - Level ID
     * @param {Object} progress - Player progress object
     * @returns {boolean}
     */
    function isLevelUnlocked(levelId, progress) {
        const level = LevelData[levelId];
        if (!level) return false;

        // First level of world 1 is always unlocked
        if (level.world === 1 && level.levelNumber === 1) return true;

        // Check if world is unlocked
        if (!isWorldUnlocked(level.world, progress)) return false;

        // Check if previous level in same world is completed
        if (level.levelNumber > 1) {
            const prevLevelId = `${level.world}-${level.levelNumber - 1}`;
            return progress.levelStars && progress.levelStars[prevLevelId] > 0;
        }

        return true;
    }

    /**
     * Get next level after current
     * @param {string} currentLevelId - Current level ID
     * @returns {string|null}
     */
    function getNextLevel(currentLevelId) {
        const current = LevelData[currentLevelId];
        if (!current) return null;

        // Try next level in same world
        const nextInWorld = `${current.world}-${current.levelNumber + 1}`;
        if (LevelData[nextInWorld]) return nextInWorld;

        // Try first level of next world
        const nextWorld = current.world + 1;
        const nextWorldFirst = `${nextWorld}-1`;
        if (LevelData[nextWorldFirst]) return nextWorldFirst;

        return null;
    }

    /**
     * Calculate stars based on completion time
     * @param {number} actualTime - Actual completion time in seconds
     * @param {number} optimalTime - Optimal time from level definition
     * @returns {number} 1-3 stars
     */
    function calculateStars(actualTime, optimalTime) {
        const ratio = actualTime / optimalTime;

        if (ratio <= 1.2) return 3;
        if (ratio <= 1.8) return 2;
        return 1;
    }

    /**
     * Calculate points for level completion
     * @param {string} levelId - Level ID
     * @param {number} actualTime - Actual completion time
     * @returns {Object} { stars, points }
     */
    function calculateScore(levelId, actualTime) {
        const level = LevelData[levelId];
        if (!level) return { stars: 0, points: 0 };

        const stars = calculateStars(actualTime, level.optimalTime);
        const timeMultiplier = Math.min(1, level.optimalTime / actualTime);
        const basePoints = Math.floor(level.basePoints * timeMultiplier);
        const starBonus = stars * 100;

        return {
            stars,
            points: basePoints + starBonus
        };
    }

    return {
        Worlds,
        getLevel,
        getLevelsForWorld,
        getWorld,
        getAllWorlds,
        isWorldUnlocked,
        isLevelUnlocked,
        getNextLevel,
        calculateStars,
        calculateScore
    };
})();

window.Levels = Levels;
