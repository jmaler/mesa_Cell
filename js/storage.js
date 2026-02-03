/**
 * Storage - Mesa SDK wrapper for progress persistence
 */

const Storage = (function() {
    'use strict';

    const PROGRESS_KEY = 'cell_conveyor_progress';

    // Default progress structure
    const defaultProgress = {
        levelStars: {},      // { 'levelId': stars (1-3) }
        levelTimes: {},      // { 'levelId': bestTime in seconds }
        totalScore: 0,
        totalStars: 0
    };

    let cachedProgress = null;

    /**
     * Load progress from Mesa SDK
     * @returns {Promise<Object>}
     */
    async function loadProgress() {
        try {
            const data = await Mesa.data.getItem(PROGRESS_KEY);
            if (data && typeof data === 'string') {
                cachedProgress = JSON.parse(data);
                cachedProgress = { ...defaultProgress, ...cachedProgress };
            } else if (data && typeof data === 'object') {
                cachedProgress = { ...defaultProgress, ...data };
            } else {
                cachedProgress = { ...defaultProgress };
            }
        } catch (e) {
            console.warn('[Storage] Failed to load progress:', e);
            cachedProgress = { ...defaultProgress };
        }
        return cachedProgress;
    }

    /**
     * Save progress to Mesa SDK
     * @returns {Promise<void>}
     */
    async function saveProgress() {
        if (!cachedProgress) return;
        try {
            await Mesa.data.setItem(PROGRESS_KEY, JSON.stringify(cachedProgress));
        } catch (e) {
            console.warn('[Storage] Failed to save progress:', e);
        }
    }

    /**
     * Get current progress (cached)
     * @returns {Object}
     */
    function getProgress() {
        return cachedProgress || { ...defaultProgress };
    }

    /**
     * Get star rating for a level
     * @param {string} levelId
     * @returns {number} 0-3 (0 = not played)
     */
    function getLevelStars(levelId) {
        if (!cachedProgress || !cachedProgress.levelStars) return 0;
        return cachedProgress.levelStars[levelId] || 0;
    }

    /**
     * Get best time for a level
     * @param {string} levelId
     * @returns {number|null} Time in seconds or null if not completed
     */
    function getLevelBestTime(levelId) {
        if (!cachedProgress || !cachedProgress.levelTimes) return null;
        return cachedProgress.levelTimes[levelId] || null;
    }

    /**
     * Complete a level
     * @param {string} levelId - Level identifier
     * @param {number} completionTime - Time in seconds
     * @param {number} stars - Stars earned (1-3)
     * @param {number} points - Points earned
     * @returns {Promise<{isNewBest: boolean, isFirstCompletion: boolean}>}
     */
    async function completeLevel(levelId, completionTime, stars, points) {
        if (!cachedProgress) {
            await loadProgress();
        }

        const oldStars = cachedProgress.levelStars[levelId] || 0;
        const oldTime = cachedProgress.levelTimes[levelId] || null;
        const isFirstCompletion = oldStars === 0;

        let isNewBest = false;

        // Update if first completion or better stars
        if (stars > oldStars) {
            isNewBest = true;

            // Calculate score difference
            const level = Levels.getLevel(levelId);
            const oldScore = oldStars > 0 ? Levels.calculateScore(levelId, oldTime).points : 0;
            const scoreDiff = points - oldScore;

            cachedProgress.levelStars[levelId] = stars;
            cachedProgress.totalScore += scoreDiff;
            cachedProgress.totalStars = Object.values(cachedProgress.levelStars)
                .reduce((sum, s) => sum + s, 0);
        }

        // Update best time if better
        if (oldTime === null || completionTime < oldTime) {
            cachedProgress.levelTimes[levelId] = completionTime;
        }

        await saveProgress();

        return { isNewBest, isFirstCompletion };
    }

    /**
     * Check if a level is completed (has any stars)
     * @param {string} levelId
     * @returns {boolean}
     */
    function isLevelCompleted(levelId) {
        return getLevelStars(levelId) > 0;
    }

    /**
     * Get total score
     * @returns {number}
     */
    function getTotalScore() {
        return cachedProgress ? cachedProgress.totalScore : 0;
    }

    /**
     * Get total stars
     * @returns {number}
     */
    function getTotalStars() {
        return cachedProgress ? cachedProgress.totalStars : 0;
    }

    /**
     * Get count of completed levels for a world
     * @param {number} worldNum - World number
     * @returns {number}
     */
    function getWorldCompletedCount(worldNum) {
        if (!cachedProgress || !cachedProgress.levelStars) return 0;

        return Object.keys(cachedProgress.levelStars)
            .filter(id => {
                const level = Levels.getLevel(id);
                return level && level.world === worldNum && cachedProgress.levelStars[id] > 0;
            }).length;
    }

    /**
     * Get total stars for a world
     * @param {number} worldNum - World number
     * @returns {number}
     */
    function getWorldStars(worldNum) {
        if (!cachedProgress || !cachedProgress.levelStars) return 0;

        return Object.entries(cachedProgress.levelStars)
            .filter(([id]) => {
                const level = Levels.getLevel(id);
                return level && level.world === worldNum;
            })
            .reduce((sum, [, stars]) => sum + stars, 0);
    }

    /**
     * Get max possible stars for a world
     * @param {number} worldNum - World number
     * @returns {number}
     */
    function getWorldMaxStars(worldNum) {
        const levels = Levels.getLevelsForWorld(worldNum);
        return levels.length * 3;
    }

    /**
     * Submit score to leaderboard
     * @returns {Promise<void>}
     */
    async function submitToLeaderboard() {
        if (!cachedProgress) return;

        const score = cachedProgress.totalScore;
        const user = Mesa.user.get();
        const playerName = user ? user.username : 'Player';

        // Format with spaces for readability
        const displayValue = score.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

        try {
            await Mesa.leaderboard.submit({
                playerName: playerName,
                displayValue: displayValue,
                sortValue: score
            });
        } catch (e) {
            // Silently fail - leaderboard is optional
            console.warn('[Storage] Leaderboard submit failed:', e);
        }
    }

    /**
     * Reset all progress (for testing)
     * @returns {Promise<void>}
     */
    async function resetProgress() {
        cachedProgress = { ...defaultProgress };
        await saveProgress();
    }

    return {
        loadProgress,
        saveProgress,
        getProgress,
        getLevelStars,
        getLevelBestTime,
        completeLevel,
        isLevelCompleted,
        getTotalScore,
        getTotalStars,
        getWorldCompletedCount,
        getWorldStars,
        getWorldMaxStars,
        submitToLeaderboard,
        resetProgress
    };
})();

window.Storage = Storage;
