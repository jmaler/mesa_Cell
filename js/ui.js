/**
 * UI - Screen management, transitions, and UI helpers
 */

const UI = (function() {
    'use strict';

    // Screen elements
    let screens = {};
    let currentScreen = 'title';
    let selectedWorld = 1;
    let tutorialPage = 1;

    /**
     * Initialize UI
     */
    function init() {
        screens = {
            title: document.getElementById('screen-title'),
            levels: document.getElementById('screen-levels'),
            play: document.getElementById('screen-play'),
            tutorial: document.getElementById('screen-tutorial'),
            victory: document.getElementById('screen-victory'),
            pause: document.getElementById('screen-pause')
        };

        setupEventListeners();
    }

    /**
     * Set up event listeners
     */
    function setupEventListeners() {
        // Title screen
        document.getElementById('btn-play').addEventListener('click', () => {
            GameAudio.playUIClick();
            showScreen('levels');
        });

        document.getElementById('btn-tutorial').addEventListener('click', () => {
            GameAudio.playUIClick();
            showTutorial();
        });

        // Level select
        document.getElementById('btn-back-title').addEventListener('click', () => {
            GameAudio.playUIClick();
            showScreen('title');
        });

        // World tabs
        document.getElementById('world-tabs').addEventListener('click', (e) => {
            const tab = e.target.closest('.world-tab');
            if (!tab) return;

            const world = parseInt(tab.dataset.world);
            if (tab.classList.contains('locked')) {
                GameAudio.playError();
                return;
            }

            GameAudio.playUIClick();
            selectWorld(world);
        });

        // Play screen
        document.getElementById('btn-back-levels').addEventListener('click', () => {
            GameAudio.playUIClick();
            Game.stop();
            showScreen('levels');
        });

        document.getElementById('btn-restart').addEventListener('click', () => {
            GameAudio.playUIClick();
            Game.restart();
        });

        // Build palette
        document.getElementById('build-palette').addEventListener('click', (e) => {
            const item = e.target.closest('.palette-item');
            if (!item) return;
            if (item.classList.contains('disabled')) {
                GameAudio.playError();
                return;
            }

            GameAudio.playUIClick();
            Game.selectBuilding(item.dataset.building);
        });

        // Tutorial
        document.getElementById('btn-tutorial-prev').addEventListener('click', () => {
            GameAudio.playUIClick();
            changeTutorialPage(-1);
        });

        document.getElementById('btn-tutorial-next').addEventListener('click', () => {
            GameAudio.playUIClick();
            if (tutorialPage >= 3) {
                hideTutorial();
            } else {
                changeTutorialPage(1);
            }
        });

        // Victory
        document.getElementById('btn-victory-levels').addEventListener('click', () => {
            GameAudio.playUIClick();
            hideVictory();
            showScreen('levels');
        });

        document.getElementById('btn-victory-next').addEventListener('click', () => {
            GameAudio.playUIClick();
            hideVictory();
            playNextLevel();
        });

        // Pause
        document.getElementById('btn-resume').addEventListener('click', () => {
            GameAudio.playUIClick();
            hidePause();
            Game.resume();
        });

        document.getElementById('btn-pause-restart').addEventListener('click', () => {
            GameAudio.playUIClick();
            hidePause();
            Game.restart();
        });

        document.getElementById('btn-pause-exit').addEventListener('click', () => {
            GameAudio.playUIClick();
            hidePause();
            Game.stop();
            showScreen('levels');
        });
    }

    /**
     * Show a screen
     */
    function showScreen(name) {
        // Hide current screen
        if (screens[currentScreen]) {
            screens[currentScreen].classList.remove('active');
        }

        currentScreen = name;

        // Update screen content if needed
        if (name === 'title') {
            updateTitleScreen();
        } else if (name === 'levels') {
            updateLevelSelectScreen();
        }

        // Show new screen
        screens[name].classList.add('active');
    }

    /**
     * Update title screen
     */
    function updateTitleScreen() {
        const totalStars = Storage.getTotalStars();
        const maxStars = Levels.getLevelsForWorld(1).length * 3; // MVP: only world 1
        document.getElementById('title-stars').textContent = `${totalStars} / ${maxStars}`;
    }

    /**
     * Update level select screen
     */
    function updateLevelSelectScreen() {
        updateWorldTabs();
        updateLevelGrid();
    }

    /**
     * Update world tabs
     */
    function updateWorldTabs() {
        const progress = Storage.getProgress();

        document.querySelectorAll('.world-tab').forEach(tab => {
            const world = parseInt(tab.dataset.world);
            const isUnlocked = Levels.isWorldUnlocked(world, progress);
            const levels = Levels.getLevelsForWorld(world);

            tab.classList.toggle('locked', !isUnlocked);
            tab.classList.toggle('active', world === selectedWorld);

            if (isUnlocked && levels.length > 0) {
                const completed = Storage.getWorldCompletedCount(world);
                tab.querySelector('.world-progress').textContent = `${completed}/${levels.length}`;
                tab.querySelector('.world-lock')?.remove();
            }
        });
    }

    /**
     * Select a world
     */
    function selectWorld(world) {
        selectedWorld = world;
        updateWorldTabs();
        updateLevelGrid();
    }

    /**
     * Update level grid
     */
    function updateLevelGrid() {
        const grid = document.getElementById('levels-grid');
        grid.innerHTML = '';

        const levels = Levels.getLevelsForWorld(selectedWorld);
        const progress = Storage.getProgress();

        for (const level of levels) {
            const isUnlocked = Levels.isLevelUnlocked(level.id, progress);
            const stars = Storage.getLevelStars(level.id);

            const btn = document.createElement('button');
            btn.className = 'level-btn';
            if (stars > 0) btn.classList.add('completed');
            if (!isUnlocked) btn.classList.add('locked');

            // Stars HTML
            let starsHtml = '';
            for (let i = 0; i < 3; i++) {
                starsHtml += `<span class="level-star ${i < stars ? 'filled' : ''}">&#9733;</span>`;
            }

            btn.innerHTML = `
                <span class="level-num">${level.levelNumber}</span>
                <span class="level-name">${level.name.en}</span>
                <div class="level-stars">${starsHtml}</div>
            `;

            if (isUnlocked) {
                btn.addEventListener('click', () => {
                    GameAudio.playUIClick();
                    startLevel(level.id);
                });
            } else {
                btn.addEventListener('click', () => {
                    GameAudio.playError();
                });
            }

            grid.appendChild(btn);
        }
    }

    /**
     * Start a level
     */
    function startLevel(levelId) {
        const levelData = Levels.getLevel(levelId);
        if (!levelData) {
            console.error('[UI] Level not found:', levelId);
            return;
        }

        // Update level title
        document.getElementById('level-title').textContent =
            `Level ${levelData.id}: ${levelData.name.en}`;

        // Update goal text
        const goal = levelData.goal;
        let goalText = '';
        if (goal.type === 'accumulate') {
            const resourceInfo = Buildings.getResource(goal.resource);
            const resourceName = resourceInfo ? resourceInfo.name : goal.resource;
            goalText = `Accumulate ${goal.amount} ${resourceName}`;
        }
        document.getElementById('goal-text').textContent = goalText;

        // Update build palette based on available buildings
        updateBuildPalette(levelData.availableBuildings);

        showScreen('play');

        // Small delay for transition
        setTimeout(() => {
            Game.startLevel(levelData);
        }, 50);
    }

    /**
     * Update build palette with available buildings
     */
    function updateBuildPalette(availableBuildings) {
        const palette = document.getElementById('build-palette');

        document.querySelectorAll('.palette-item').forEach(item => {
            const buildingType = item.dataset.building;
            if (buildingType === 'delete') {
                item.style.display = '';
                return;
            }

            if (availableBuildings.includes(buildingType)) {
                item.style.display = '';
            } else {
                item.style.display = 'none';
            }
        });
    }

    /**
     * Play next level
     */
    function playNextLevel() {
        const currentId = Game.getCurrentLevelId();
        const nextId = Levels.getNextLevel(currentId);

        if (nextId) {
            const progress = Storage.getProgress();
            if (Levels.isLevelUnlocked(nextId, progress)) {
                startLevel(nextId);
            } else {
                // Next level locked, go to level select
                showScreen('levels');
            }
        } else {
            // No more levels
            showScreen('levels');
        }
    }

    /**
     * Show tutorial
     */
    function showTutorial() {
        tutorialPage = 1;
        updateTutorialPage();
        screens.tutorial.classList.add('active');
    }

    /**
     * Hide tutorial
     */
    function hideTutorial() {
        screens.tutorial.classList.remove('active');
    }

    /**
     * Change tutorial page
     */
    function changeTutorialPage(delta) {
        tutorialPage = Math.max(1, Math.min(3, tutorialPage + delta));
        updateTutorialPage();
    }

    /**
     * Update tutorial page display
     */
    function updateTutorialPage() {
        // Show/hide pages
        document.querySelectorAll('.tutorial-page').forEach(page => {
            const pageNum = parseInt(page.dataset.page);
            page.style.display = pageNum === tutorialPage ? '' : 'none';
        });

        // Update dots
        document.querySelectorAll('.tutorial-dots .dot').forEach((dot, i) => {
            dot.classList.toggle('active', i + 1 === tutorialPage);
        });

        // Update buttons
        document.getElementById('btn-tutorial-prev').disabled = tutorialPage === 1;
        document.getElementById('btn-tutorial-next').textContent =
            tutorialPage >= 3 ? 'GOT IT!' : 'Next \u2192';
    }

    /**
     * Show victory overlay
     */
    function showVictory(levelId, time, stars, points, result) {
        const level = Levels.getLevel(levelId);

        // Update stats
        document.getElementById('victory-time').textContent = Events.formatTime(time);
        document.getElementById('victory-optimal').textContent = Events.formatTime(level.optimalTime);

        // Update stars
        const ratingContainer = document.getElementById('victory-rating');
        ratingContainer.innerHTML = '';
        for (let i = 0; i < 3; i++) {
            const star = document.createElement('span');
            star.className = 'star';
            star.textContent = '\u2605';
            if (i < stars) {
                star.classList.add('filled');
                star.style.animationDelay = `${i * 0.15}s`;
            }
            ratingContainer.appendChild(star);
        }

        // Check if next level available
        const nextId = Levels.getNextLevel(levelId);
        const nextBtn = document.getElementById('btn-victory-next');
        if (nextId) {
            const progress = Storage.getProgress();
            nextBtn.style.display = Levels.isLevelUnlocked(nextId, progress) ? '' : 'none';
        } else {
            nextBtn.style.display = 'none';
        }

        screens.victory.classList.add('active');
    }

    /**
     * Hide victory overlay
     */
    function hideVictory() {
        screens.victory.classList.remove('active');
    }

    /**
     * Show pause overlay
     */
    function showPause() {
        Game.pause();
        screens.pause.classList.add('active');
    }

    /**
     * Hide pause overlay
     */
    function hidePause() {
        screens.pause.classList.remove('active');
    }

    /**
     * Get current screen name
     */
    function getCurrentScreen() {
        return currentScreen;
    }

    return {
        init,
        showScreen,
        updateTitleScreen,
        updateLevelSelectScreen,
        showVictory,
        hideVictory,
        showPause,
        hidePause,
        showTutorial,
        hideTutorial,
        getCurrentScreen
    };
})();

window.UI = UI;
