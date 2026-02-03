/**
 * Game - Canvas rendering and input handling
 */

const Game = (function() {
    'use strict';

    // Canvas elements
    let canvas = null;
    let ctx = null;

    // Game state
    let isPlaying = false;
    let currentLevelId = null;
    let selectedBuilding = null;
    let hoverCell = null;

    // Animation
    let lastFrameTime = 0;
    let animationId = null;

    // Colors
    const colors = {
        background: '#0a1015',
        gridCell: '#1a2a35',
        gridBorder: '#2a3a45',
        gridHover: '#2a4a55',
        validPlacement: 'rgba(0, 255, 136, 0.3)',
        invalidPlacement: 'rgba(255, 68, 68, 0.3)',

        // Resources
        glucose: '#ffcc00',
        oxygen: '#00ccff',
        aminoAcid: '#ff66cc',
        atp: '#ffff00',
        rawProtein: '#9966ff',
        foldedProtein: '#6699ff',
        exportProtein: '#00ff88',
        enzyme: '#ff9900',
        waste: '#666655',

        // Organelles
        mitochondria: '#ff8800',
        ribosome: '#9966cc',
        er: '#6699cc',
        golgi: '#66cc99',
        lysosome: '#cc6666',
        vacuole: '#6699ff',

        // Conveyors
        conveyor: '#556677',
        conveyorActive: '#88aacc',
        splitter: '#00cccc',
        merger: '#cc00cc',

        // Ports
        portGlow: 'rgba(255, 255, 255, 0.3)'
    };

    /**
     * Initialize game canvas
     */
    function init() {
        canvas = document.getElementById('game-canvas');
        ctx = canvas.getContext('2d');

        // Event listeners
        canvas.addEventListener('click', handleClick);
        canvas.addEventListener('mousemove', handleMouseMove);
        canvas.addEventListener('mouseleave', handleMouseLeave);
        canvas.addEventListener('touchstart', handleTouch, { passive: false });

        window.addEventListener('resize', resizeCanvas);
    }

    /**
     * Resize canvas to fit container
     */
    function resizeCanvas() {
        const container = canvas.parentElement;
        if (!container) return;

        const containerWidth = container.clientWidth;
        const containerHeight = container.clientHeight;

        // Calculate size to fit container as a square
        const size = Math.min(containerWidth, containerHeight, 600);

        canvas.width = size;
        canvas.height = size;

        if (isPlaying) {
            render();
        }
    }

    /**
     * Start a level
     * @param {Object} levelData - Level configuration
     */
    function startLevel(levelData) {
        currentLevelId = levelData.id;
        isPlaying = true;
        selectedBuilding = null;
        hoverCell = null;

        // Initialize simulation
        Simulation.init(levelData);
        Simulation.start();

        // Resize and start render loop
        resizeCanvas();
        lastFrameTime = performance.now();
        gameLoop(lastFrameTime);

        Mesa.game.gameplayStart();
    }

    /**
     * Stop current level
     */
    function stop() {
        isPlaying = false;
        Simulation.stop();

        if (animationId) {
            cancelAnimationFrame(animationId);
            animationId = null;
        }

        Mesa.game.gameplayStop();
    }

    /**
     * Pause game
     */
    function pause() {
        Simulation.pause();
    }

    /**
     * Resume game
     */
    function resume() {
        Simulation.resume();
        lastFrameTime = performance.now();
    }

    /**
     * Restart current level
     */
    function restart() {
        if (!currentLevelId) return;
        const levelData = Levels.getLevel(currentLevelId);
        if (levelData) {
            startLevel(levelData);
        }
    }

    /**
     * Main game loop
     */
    function gameLoop(currentTime) {
        if (!isPlaying) return;

        // Update simulation
        Simulation.tick(currentTime);

        // Check for level completion
        const simState = Simulation.getState();
        if (simState.goalMet) {
            handleLevelComplete();
            return;
        }

        // Render
        render();

        // Update UI
        updateUI(simState);

        // Continue loop
        animationId = requestAnimationFrame(gameLoop);
    }

    /**
     * Render the game
     */
    function render() {
        if (!ctx) return;

        const simState = Simulation.getState();
        const { grid, buildings, ports, particles } = simState;

        const cellSize = canvas.width / grid.width;

        // Clear canvas
        ctx.fillStyle = colors.background;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Draw grid
        drawGrid(grid, cellSize);

        // Draw placement preview
        if (selectedBuilding && hoverCell) {
            drawPlacementPreview(cellSize);
        }

        // Draw ports
        drawPorts(ports, cellSize, grid);

        // Draw conveyors
        drawConveyors(buildings, cellSize);

        // Draw buildings
        drawBuildings(buildings, cellSize);

        // Draw particles
        drawParticles(particles, cellSize);
    }

    /**
     * Draw the grid
     */
    function drawGrid(grid, cellSize) {
        const padding = 2;

        for (let y = 0; y < grid.height; y++) {
            for (let x = 0; x < grid.width; x++) {
                const cell = grid.cells[y][x];
                const px = x * cellSize + padding;
                const py = y * cellSize + padding;
                const size = cellSize - padding * 2;

                // Cell background
                ctx.fillStyle = colors.gridCell;

                // Hover highlight
                if (hoverCell && hoverCell.x === x && hoverCell.y === y && !cell.building) {
                    ctx.fillStyle = colors.gridHover;
                }

                roundRect(ctx, px, py, size, size, 4);
                ctx.fill();

                // Border
                ctx.strokeStyle = colors.gridBorder;
                ctx.lineWidth = 1;
                ctx.stroke();
            }
        }
    }

    /**
     * Draw input ports
     */
    function drawPorts(ports, cellSize, grid) {
        for (const port of ports) {
            const resourceInfo = Buildings.getResource(port.type);
            const color = resourceInfo ? resourceInfo.color : '#ffffff';

            // Draw on edge of grid
            let px, py;

            if (port.position.x === 0) {
                // Left edge
                px = 0;
                py = port.cellY * cellSize + cellSize / 2;
            } else if (port.position.x >= grid.width) {
                // Right edge
                px = canvas.width;
                py = port.cellY * cellSize + cellSize / 2;
            } else if (port.position.y === 0) {
                // Top edge
                px = port.cellX * cellSize + cellSize / 2;
                py = 0;
            } else {
                // Bottom edge
                px = port.cellX * cellSize + cellSize / 2;
                py = canvas.height;
            }

            // Glow
            ctx.beginPath();
            ctx.arc(px, py, cellSize * 0.4, 0, Math.PI * 2);
            ctx.fillStyle = color;
            ctx.shadowColor = color;
            ctx.shadowBlur = 15;
            ctx.fill();
            ctx.shadowBlur = 0;

            // Inner circle
            ctx.beginPath();
            ctx.arc(px, py, cellSize * 0.25, 0, Math.PI * 2);
            ctx.fillStyle = colors.background;
            ctx.fill();

            // Resource icon (small dot)
            ctx.beginPath();
            ctx.arc(px, py, cellSize * 0.12, 0, Math.PI * 2);
            ctx.fillStyle = color;
            ctx.fill();
        }
    }

    /**
     * Check if a cell has a conveyor or connectable building
     */
    function hasConnection(x, y, grid) {
        const cell = grid.cells[y]?.[x];
        if (!cell?.building) return false;
        const type = cell.building.type;
        // Conveyors connect to other conveyors and organelles
        return true;
    }

    /**
     * Check if a cell has a conveyor type
     */
    function hasConveyor(x, y, grid) {
        const cell = grid.cells[y]?.[x];
        if (!cell?.building) return false;
        const type = cell.building.type;
        return type === 'conveyor' || type === 'splitter' || type === 'merger';
    }

    /**
     * Draw conveyors with bending based on neighbors
     */
    function drawConveyors(buildings, cellSize) {
        const simState = Simulation.getState();
        const grid = simState.grid;

        for (const building of buildings) {
            if (building.type !== 'conveyor' && building.type !== 'splitter' && building.type !== 'merger') {
                continue;
            }

            const x = building.x;
            const y = building.y;
            const cx = x * cellSize + cellSize / 2;
            const cy = y * cellSize + cellSize / 2;
            const size = cellSize * 0.7;
            const lineWidth = cellSize * 0.18;

            // Base color
            let color = colors.conveyor;
            if (building.type === 'splitter') color = colors.splitter;
            if (building.type === 'merger') color = colors.merger;

            // Check neighbors for connections
            const hasUp = hasConnection(x, y - 1, grid);
            const hasDown = hasConnection(x, y + 1, grid);
            const hasLeft = hasConnection(x - 1, y, grid);
            const hasRight = hasConnection(x + 1, y, grid);

            ctx.save();
            ctx.translate(cx, cy);
            ctx.strokeStyle = color;
            ctx.fillStyle = color;
            ctx.lineWidth = lineWidth;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';

            // Draw connection lines to neighbors
            ctx.beginPath();
            if (hasUp) {
                ctx.moveTo(0, 0);
                ctx.lineTo(0, -size / 2);
            }
            if (hasDown) {
                ctx.moveTo(0, 0);
                ctx.lineTo(0, size / 2);
            }
            if (hasLeft) {
                ctx.moveTo(0, 0);
                ctx.lineTo(-size / 2, 0);
            }
            if (hasRight) {
                ctx.moveTo(0, 0);
                ctx.lineTo(size / 2, 0);
            }
            // If no connections, draw a dot
            if (!hasUp && !hasDown && !hasLeft && !hasRight) {
                ctx.moveTo(0, 0);
                ctx.arc(0, 0, lineWidth / 2, 0, Math.PI * 2);
            }
            ctx.stroke();

            // Draw direction arrow in the center
            const arrowSize = cellSize * 0.25;
            const rotations = { up: -90, down: 90, left: 180, right: 0 };
            ctx.rotate((rotations[building.direction] || 0) * Math.PI / 180);

            // Arrow head
            ctx.beginPath();
            ctx.moveTo(-arrowSize / 2, -arrowSize / 2);
            ctx.lineTo(arrowSize / 2, 0);
            ctx.lineTo(-arrowSize / 2, arrowSize / 2);
            ctx.closePath();
            ctx.fill();

            ctx.restore();
        }
    }

    /**
     * Draw organelle buildings
     */
    function drawBuildings(buildings, cellSize) {
        for (const building of buildings) {
            if (building.type === 'conveyor' || building.type === 'splitter' || building.type === 'merger') {
                continue;
            }

            const typeInfo = Buildings.getType(building.type);
            if (!typeInfo) continue;

            const [width, height] = typeInfo.size;
            const px = building.x * cellSize;
            const py = building.y * cellSize;
            const w = width * cellSize;
            const h = height * cellSize;
            const padding = 4;

            // Get organelle color
            const color = colors[building.type] || '#888888';

            // Glow when active
            if (building.active) {
                ctx.shadowColor = color;
                ctx.shadowBlur = 20;
            }

            // Draw organelle shape based on type
            ctx.fillStyle = color;

            if (building.type === 'mitochondria') {
                // Oval shape
                ctx.beginPath();
                ctx.ellipse(
                    px + w / 2,
                    py + h / 2,
                    (w - padding * 2) / 2,
                    (h - padding * 2) / 2,
                    0, 0, Math.PI * 2
                );
                ctx.fill();

                // Inner membrane pattern
                ctx.strokeStyle = colors.background;
                ctx.lineWidth = 2;
                ctx.beginPath();
                const waveCount = 3;
                for (let i = 0; i < waveCount; i++) {
                    const y = py + padding + (h - padding * 2) * (i + 0.5) / waveCount;
                    ctx.moveTo(px + padding + 8, y);
                    ctx.quadraticCurveTo(px + w / 2, y + 5, px + w - padding - 8, y);
                }
                ctx.stroke();
            } else {
                // Default rounded rectangle
                roundRect(ctx, px + padding, py + padding, w - padding * 2, h - padding * 2, 8);
                ctx.fill();
            }

            ctx.shadowBlur = 0;

            // Draw lock icon for preplaced buildings
            if (building.isPreplaced) {
                ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
                ctx.font = `${cellSize * 0.3}px sans-serif`;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText('\u{1F512}', px + w / 2, py + h / 2);
            }
        }
    }

    /**
     * Draw resource particles
     */
    function drawParticles(particles, cellSize) {
        for (const particle of particles) {
            const resourceInfo = Buildings.getResource(particle.type);
            const color = resourceInfo ? resourceInfo.color : '#ffffff';

            const px = particle.x * cellSize;
            const py = particle.y * cellSize;
            const radius = cellSize * 0.15;

            // Glow
            ctx.shadowColor = color;
            ctx.shadowBlur = 8;

            ctx.beginPath();
            ctx.arc(px, py, radius, 0, Math.PI * 2);
            ctx.fillStyle = color;
            ctx.fill();

            ctx.shadowBlur = 0;
        }
    }

    /**
     * Draw placement preview
     */
    function drawPlacementPreview(cellSize) {
        const typeInfo = Buildings.getType(selectedBuilding);
        if (!typeInfo) return;

        const [width, height] = typeInfo.size;
        const canPlace = Simulation.canPlace(selectedBuilding, hoverCell.x, hoverCell.y);

        const px = hoverCell.x * cellSize;
        const py = hoverCell.y * cellSize;
        const w = width * cellSize;
        const h = height * cellSize;

        // Highlight color
        ctx.fillStyle = canPlace ? colors.validPlacement : colors.invalidPlacement;
        roundRect(ctx, px + 2, py + 2, w - 4, h - 4, 4);
        ctx.fill();

        // Ghost building
        const color = colors[selectedBuilding] || colors.conveyor;
        ctx.fillStyle = color;
        ctx.globalAlpha = 0.5;

        if (selectedBuilding === 'conveyor' || selectedBuilding === 'splitter' || selectedBuilding === 'merger') {
            // Arrow preview
            const cx = px + cellSize / 2;
            const cy = py + cellSize / 2;
            const size = cellSize * 0.5;

            ctx.beginPath();
            ctx.moveTo(cx - size / 3, cy - size / 4);
            ctx.lineTo(cx + size / 4, cy);
            ctx.lineTo(cx - size / 3, cy + size / 4);
            ctx.closePath();
            ctx.fill();
        } else {
            roundRect(ctx, px + 6, py + 6, w - 12, h - 12, 6);
            ctx.fill();
        }

        ctx.globalAlpha = 1;
    }

    /**
     * Helper: Draw rounded rectangle
     */
    function roundRect(ctx, x, y, width, height, radius) {
        ctx.beginPath();
        ctx.moveTo(x + radius, y);
        ctx.lineTo(x + width - radius, y);
        ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
        ctx.lineTo(x + width, y + height - radius);
        ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
        ctx.lineTo(x + radius, y + height);
        ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
        ctx.lineTo(x, y + radius);
        ctx.quadraticCurveTo(x, y, x + radius, y);
        ctx.closePath();
    }

    /**
     * Handle canvas click
     */
    function handleClick(e) {
        if (!isPlaying) return;

        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        processClick(x, y);
    }

    /**
     * Handle touch
     */
    function handleTouch(e) {
        if (!isPlaying) return;
        e.preventDefault();

        const rect = canvas.getBoundingClientRect();
        const touch = e.touches[0];
        const x = touch.clientX - rect.left;
        const y = touch.clientY - rect.top;

        processClick(x, y);
    }

    /**
     * Process click at canvas coordinates
     */
    function processClick(x, y) {
        const simState = Simulation.getState();
        const cellSize = canvas.width / simState.grid.width;

        // Scale coordinates
        const rect = canvas.getBoundingClientRect();
        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;

        const scaledX = x * scaleX;
        const scaledY = y * scaleY;

        const cellX = Math.floor(scaledX / cellSize);
        const cellY = Math.floor(scaledY / cellSize);

        if (cellX < 0 || cellX >= simState.grid.width ||
            cellY < 0 || cellY >= simState.grid.height) {
            return;
        }

        // If delete tool selected
        if (selectedBuilding === 'delete') {
            if (Simulation.removeBuilding(cellX, cellY)) {
                render();
            } else {
                GameAudio.playError();
            }
            return;
        }

        // Click existing conveyor to rotate (only when same conveyor type tool is selected)
        const cell = Simulation.getCell(cellX, cellY);
        if (cell?.building && selectedBuilding) {
            const b = cell.building;
            const isConveyorType = b.type === 'conveyor' || b.type === 'splitter' || b.type === 'merger';
            const sameTypeSelected = selectedBuilding === b.type;

            if (isConveyorType && sameTypeSelected && !b.isPreplaced) {
                const dirs = ['right', 'down', 'left', 'up'];
                const idx = dirs.indexOf(b.direction);
                b.direction = dirs[(idx + 1) % 4];
                Simulation.markConnectionsDirty();
                GameAudio.playUIClick();
                render();
                return;
            }
        }

        // If building selected, try to place
        if (selectedBuilding) {
            if (Simulation.placeBuilding(selectedBuilding, cellX, cellY)) {
                render();
            } else {
                GameAudio.playError();
            }
            return;
        }
    }

    /**
     * Handle mouse move for hover preview
     */
    function handleMouseMove(e) {
        if (!isPlaying) return;

        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        const simState = Simulation.getState();
        const cellSize = canvas.width / simState.grid.width;

        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;

        const cellX = Math.floor(x * scaleX / cellSize);
        const cellY = Math.floor(y * scaleY / cellSize);

        if (cellX >= 0 && cellX < simState.grid.width &&
            cellY >= 0 && cellY < simState.grid.height) {
            hoverCell = { x: cellX, y: cellY };
        } else {
            hoverCell = null;
        }
    }

    /**
     * Handle mouse leave
     */
    function handleMouseLeave() {
        hoverCell = null;
    }

    /**
     * Select a building type for placement (toggle off if same tool clicked)
     * @param {string} buildingType - Building type ID or 'delete'
     */
    function selectBuilding(buildingType) {
        // Toggle off if clicking the same tool
        if (selectedBuilding === buildingType) {
            selectedBuilding = null;
            document.querySelectorAll('.palette-item').forEach(item => {
                item.classList.remove('selected');
            });
            return;
        }

        selectedBuilding = buildingType;

        // Update palette UI
        document.querySelectorAll('.palette-item').forEach(item => {
            item.classList.remove('selected');
            if (item.dataset.building === buildingType) {
                item.classList.add('selected');
            }
        });
    }

    /**
     * Update UI elements with simulation state
     */
    function updateUI(simState) {
        // Update resources
        document.getElementById('res-atp').textContent = Math.floor(simState.resources.atp);
        document.getElementById('res-proteins').textContent = Math.floor(simState.resources.foldedProteins);
        document.getElementById('res-waste').textContent = `${Math.floor(simState.resources.waste)} / ${Simulation.WASTE_CAP}`;

        // Waste warning/danger states
        const wasteItem = document.querySelector('.waste-item');
        wasteItem.classList.remove('warning', 'danger');
        if (simState.wasteDanger) {
            wasteItem.classList.add('danger');
        } else if (simState.wasteWarning) {
            wasteItem.classList.add('warning');
        }

        // Update goal progress
        const goalAmount = simState.levelConfig.goal.amount;
        const progress = Math.min(100, (simState.goalProgress / goalAmount) * 100);
        document.getElementById('goal-progress').style.width = `${progress}%`;
        document.getElementById('goal-count').textContent = `${Math.floor(simState.goalProgress)} / ${goalAmount}`;

        // Update time
        document.getElementById('time-display').textContent = Events.formatTime(simState.elapsedTime);

        // Update events list
        updateEventsDisplay(simState);

        // Update build palette (disable if can't afford)
        updateBuildPalette(simState);
    }

    /**
     * Update events display
     */
    function updateEventsDisplay(simState) {
        const eventsList = document.getElementById('events-list');
        const events = simState.eventManager.getSchedule();

        eventsList.innerHTML = '';

        for (const event of events) {
            const div = document.createElement('div');
            div.className = 'event-item';
            if (event.active) div.classList.add('active');
            if (event.ended) div.classList.add('ended');

            div.innerHTML = `
                <span class="event-time">${Events.formatTime(event.startTime)}</span>
                <span class="event-name">${event.typeInfo.name.en}</span>
            `;

            eventsList.appendChild(div);
        }
    }

    /**
     * Update build palette availability
     */
    function updateBuildPalette(simState) {
        document.querySelectorAll('.palette-item').forEach(item => {
            const buildingType = item.dataset.building;
            if (buildingType === 'delete') return;

            const typeInfo = Buildings.getType(buildingType);
            if (!typeInfo) return;

            const canAfford = simState.resources.atp >= typeInfo.cost.atp &&
                             simState.resources.foldedProteins >= typeInfo.cost.proteins;

            item.classList.toggle('disabled', !canAfford);
        });
    }

    /**
     * Handle level completion
     */
    async function handleLevelComplete() {
        isPlaying = false;
        Simulation.stop();
        Mesa.game.gameplayStop();

        const simState = Simulation.getState();
        const completionTime = simState.elapsedTime;

        // Calculate score
        const { stars, points } = Levels.calculateScore(currentLevelId, completionTime);

        // Save progress
        const result = await Storage.completeLevel(currentLevelId, completionTime, stars, points);

        // Submit to leaderboard
        await Storage.submitToLeaderboard();

        // Play victory sound
        GameAudio.playVictory();

        // Show victory screen
        UI.showVictory(currentLevelId, completionTime, stars, points, result);
    }

    /**
     * Get current level ID
     */
    function getCurrentLevelId() {
        return currentLevelId;
    }

    return {
        init,
        startLevel,
        stop,
        pause,
        resume,
        restart,
        selectBuilding,
        resizeCanvas,
        getCurrentLevelId
    };
})();

window.Game = Game;
