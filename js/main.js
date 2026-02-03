/**
 * Main Application Controller
 * Initializes all modules and manages application lifecycle
 */

(async function() {
    'use strict';

    // Wait for DOM to be ready
    if (document.readyState === 'loading') {
        await new Promise(resolve => {
            document.addEventListener('DOMContentLoaded', resolve);
        });
    }

    console.log('[Cell Conveyor] Initializing...');

    // Show loading state
    Mesa.game.loadingStart();

    try {
        // Initialize Mesa SDK
        await Mesa.init();
        console.log('[Cell Conveyor] Mesa SDK initialized, environment:', Mesa.getEnvironment());

        // Load saved progress
        await Storage.loadProgress();
        console.log('[Cell Conveyor] Progress loaded');

        // Initialize Audio
        GameAudio.init();
        console.log('[Cell Conveyor] Audio initialized');

        // Initialize UI
        UI.init();
        console.log('[Cell Conveyor] UI initialized');

        // Initialize Game engine
        Game.init();
        console.log('[Cell Conveyor] Game engine initialized');

        // Update initial screen state
        UI.updateTitleScreen();

        // Handle resize events
        window.addEventListener('resize', () => {
            Game.resizeCanvas();
        });

        // Handle visibility change (pause/resume)
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                if (UI.getCurrentScreen() === 'play') {
                    Mesa.game.gameplayStop();
                    Game.pause();
                }
            } else {
                if (UI.getCurrentScreen() === 'play') {
                    Mesa.game.gameplayStart();
                    Game.resume();
                }
            }
        });

        // Handle keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            // Escape to pause/unpause
            if (e.key === 'Escape') {
                if (UI.getCurrentScreen() === 'play') {
                    UI.showPause();
                } else if (UI.getCurrentScreen() === 'pause') {
                    UI.hidePause();
                    Game.resume();
                }
            }

            // Number keys for building selection (1-5)
            if (UI.getCurrentScreen() === 'play') {
                const buildingKeys = {
                    '1': 'conveyor',
                    '2': 'splitter',
                    '3': 'merger',
                    '4': 'mitochondria',
                    '5': 'delete'
                };

                if (buildingKeys[e.key]) {
                    Game.selectBuilding(buildingKeys[e.key]);
                }

                // R to restart
                if (e.key === 'r' || e.key === 'R') {
                    Game.restart();
                }
            }
        });

        // Listen for Mesa events
        Mesa.on('mute', (data) => {
            console.log('[Cell Conveyor] Mute state changed:', data.muted);
        });

        Mesa.on('error', (data) => {
            console.warn('[Cell Conveyor] Mesa error:', data);
        });

        console.log('[Cell Conveyor] Initialization complete');

    } catch (error) {
        console.error('[Cell Conveyor] Initialization failed:', error);
    } finally {
        // Hide loading state
        Mesa.game.loadingEnd();
    }
})();
