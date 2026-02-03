/**
 * Simulation - Core resource flow simulation engine
 */

const Simulation = (function() {
    'use strict';

    // Constants
    const BASE_MAINTENANCE = 0; // ATP/sec for base cell (disabled for MVP)
    const WASTE_CAP = 100;
    const TICK_RATE = 10; // ticks per second

    // Connection tracking for connectivity-based production
    let connectionCache = {};  // buildingId -> { glucose: true, oxygen: false, ... }
    let connectionsDirty = true;

    /**
     * Simulation state
     */
    let state = {
        running: false,
        paused: false,
        elapsedTime: 0,
        lastTick: 0,

        // Resources
        resources: {
            atp: 0,
            foldedProteins: 0,
            waste: 0
        },

        // Goal tracking
        goalProgress: 0,
        goalMet: false,

        // Grid state
        grid: {
            width: 0,
            height: 0,
            cells: [] // 2D array of cell objects
        },

        // Placed buildings
        buildings: [],

        // Input ports
        ports: [],

        // Resource particles for visualization
        particles: [],

        // Event manager
        eventManager: null,

        // Level config
        levelConfig: null
    };

    /**
     * Check if building type is a conveyor type
     */
    function isConveyorType(type) {
        return type === 'conveyor' || type === 'splitter' || type === 'merger';
    }

    /**
     * Get output cells for a conveyor based on its type and direction
     */
    function getConveyorOutputs(building) {
        const { x, y, direction, type } = building;
        const offsets = {
            up: { dx: 0, dy: -1 },
            down: { dx: 0, dy: 1 },
            left: { dx: -1, dy: 0 },
            right: { dx: 1, dy: 0 }
        };

        if (type === 'conveyor' || type === 'merger') {
            const d = offsets[direction];
            return [{ x: x + d.dx, y: y + d.dy }];
        }
        if (type === 'splitter') {
            // Perpendicular outputs (T-shape)
            const perp = direction === 'up' || direction === 'down'
                ? ['left', 'right'] : ['up', 'down'];
            return perp.map(dir => {
                const d = offsets[dir];
                return { x: x + d.dx, y: y + d.dy };
            });
        }
        return [];
    }

    /**
     * Rebuild connection cache - traces paths from ports to organelles
     */
    function rebuildConnections() {
        connectionCache = {};

        // Init cache for each organelle
        for (const building of state.buildings) {
            if (!isConveyorType(building.type)) {
                connectionCache[building.id] = {};
            }
        }

        // Trace from each port
        for (const port of state.ports) {
            const reachable = traceFromPort(port);
            for (const buildingId of reachable) {
                connectionCache[buildingId][port.type] = true;
            }
        }

        connectionsDirty = false;
    }

    /**
     * BFS trace from a port following conveyor flow directions
     */
    function traceFromPort(port) {
        const visited = new Set();
        const reachable = [];
        const queue = [{ x: port.cellX, y: port.cellY }];

        while (queue.length > 0) {
            const { x, y } = queue.shift();
            const key = `${x},${y}`;
            if (visited.has(key)) continue;
            visited.add(key);

            const cell = state.grid.cells[y]?.[x];
            if (!cell?.building) continue;

            const building = cell.building;

            // Organelle = end of chain
            if (!isConveyorType(building.type)) {
                if (!reachable.includes(building.id)) {
                    reachable.push(building.id);
                }
                continue;
            }

            // Follow conveyor outputs
            for (const out of getConveyorOutputs(building)) {
                queue.push(out);
            }
        }

        return reachable;
    }

    /**
     * Check if a conveyor points at a target cell
     */
    function conveyorPointsAt(conv, targetX, targetY) {
        const outputs = getConveyorOutputs(conv);
        return outputs.some(o => o.x === targetX && o.y === targetY);
    }

    /**
     * Find direction toward nearest organelle
     */
    function findDirectionToOrganelle(x, y) {
        let best = 'right';
        let bestDist = Infinity;

        for (const b of state.buildings) {
            if (isConveyorType(b.type)) continue;
            const dx = b.x - x;
            const dy = b.y - y;
            const dist = Math.abs(dx) + Math.abs(dy);
            if (dist < bestDist) {
                bestDist = dist;
                best = Math.abs(dx) > Math.abs(dy)
                    ? (dx > 0 ? 'right' : 'left')
                    : (dy > 0 ? 'down' : 'up');
            }
        }
        return best;
    }

    /**
     * Mark connections as dirty (needs rebuild)
     */
    function markConnectionsDirty() {
        connectionsDirty = true;
    }

    /**
     * Initialize simulation with level config
     * @param {Object} levelConfig - Level configuration
     */
    function init(levelConfig) {
        state.levelConfig = levelConfig;
        state.running = false;
        state.paused = false;
        state.elapsedTime = 0;
        state.lastTick = 0;
        state.goalProgress = 0;
        state.goalMet = false;

        // Reset connection tracking
        connectionCache = {};
        connectionsDirty = true;

        // Initialize resources
        const initial = levelConfig.initialSetup.resources;
        state.resources = {
            atp: initial.atp || 0,
            foldedProteins: initial.foldedProteins || 0,
            waste: initial.waste || 0
        };

        // Initialize grid
        state.grid.width = levelConfig.grid.width;
        state.grid.height = levelConfig.grid.height;
        state.grid.cells = [];

        for (let y = 0; y < state.grid.height; y++) {
            const row = [];
            for (let x = 0; x < state.grid.width; x++) {
                row.push({
                    x,
                    y,
                    building: null,
                    conveyorDirection: null, // 'up', 'down', 'left', 'right'
                    isPort: false,
                    portType: null
                });
            }
            state.grid.cells.push(row);
        }

        // Initialize ports
        state.ports = levelConfig.initialSetup.ports.map(port => ({
            ...port,
            accumulatedResource: 0
        }));

        // Mark port cells
        for (const port of state.ports) {
            // Ports are on the edge, find the adjacent cell
            let cellX = port.position.x;
            let cellY = port.position.y;

            // Adjust to be within grid
            if (cellX < 0) cellX = 0;
            if (cellX >= state.grid.width) cellX = state.grid.width - 1;
            if (cellY < 0) cellY = 0;
            if (cellY >= state.grid.height) cellY = state.grid.height - 1;

            port.cellX = cellX;
            port.cellY = cellY;
        }

        // Place initial buildings
        state.buildings = [];
        for (const buildingConfig of levelConfig.initialSetup.buildings) {
            placeBuilding(buildingConfig.type, buildingConfig.position.x, buildingConfig.position.y, true);
        }

        // Initialize event manager
        state.eventManager = new Events.EventManager(levelConfig.events || []);

        // Clear particles
        state.particles = [];
    }

    /**
     * Start the simulation
     */
    function start() {
        state.running = true;
        state.paused = false;
        state.lastTick = performance.now();
    }

    /**
     * Pause the simulation
     */
    function pause() {
        state.paused = true;
    }

    /**
     * Resume the simulation
     */
    function resume() {
        state.paused = false;
        state.lastTick = performance.now();
    }

    /**
     * Stop the simulation
     */
    function stop() {
        state.running = false;
    }

    /**
     * Main simulation tick
     * @param {number} currentTime - Current timestamp from requestAnimationFrame
     */
    function tick(currentTime) {
        if (!state.running || state.paused || state.goalMet) return;

        const deltaMs = currentTime - state.lastTick;
        const deltaSec = deltaMs / 1000;

        // Only tick at fixed intervals
        if (deltaMs < 1000 / TICK_RATE) return;

        state.lastTick = currentTime;
        state.elapsedTime += deltaSec;

        // Update events
        const eventChanges = state.eventManager.update(state.elapsedTime);
        if (eventChanges.started.length > 0 || eventChanges.ended.length > 0) {
            GameAudio.playEventStart();
        }

        // Get current modifiers
        const modifiers = state.eventManager.getModifiers();

        // Check waste overflow
        const wasteOverflow = state.resources.waste >= WASTE_CAP;

        // Apply base maintenance
        const totalMaintenance = BASE_MAINTENANCE + modifiers.maintenanceBonus + getTotalBuildingMaintenance();
        state.resources.atp = Math.max(0, state.resources.atp - totalMaintenance * deltaSec);

        // Process input ports (spawn particles for visual feedback)
        if (!wasteOverflow) {
            processInputPorts(deltaSec, modifiers);
        }

        // Process organelles (connectivity-based production)
        if (!wasteOverflow) {
            processOrganelles(deltaSec, modifiers);
        }

        // Update particles (visual only)
        updateParticles(deltaSec);

        // Check goal progress
        checkGoalProgress(modifiers);
    }

    /**
     * Process input ports - spawn resources
     */
    function processInputPorts(deltaSec, modifiers) {
        for (const port of state.ports) {
            // Get input multiplier from events
            const multiplier = modifiers.inputMultiplier[port.type] || 1;
            const rate = port.rate * multiplier;

            // Accumulate resource
            port.accumulatedResource += rate * deltaSec;

            // If we have a full unit, try to send it
            while (port.accumulatedResource >= 1) {
                // Find connected conveyor
                const cell = state.grid.cells[port.cellY]?.[port.cellX];
                if (cell && (cell.building?.type === 'conveyor' || cell.building?.type === 'splitter' || cell.building?.type === 'merger')) {
                    // Spawn a particle
                    spawnParticle(port.type, port.cellX, port.cellY);
                    port.accumulatedResource -= 1;
                } else {
                    // No connection, resource is lost
                    port.accumulatedResource -= 1;
                }
            }
        }
    }

    /**
     * Process organelles - connectivity-based production
     */
    function processOrganelles(deltaSec, modifiers) {
        // Rebuild connections if needed
        if (connectionsDirty) {
            rebuildConnections();
        }

        for (const building of state.buildings) {
            if (building.type !== 'mitochondria') continue; // MVP: only mitochondria

            const typeInfo = Buildings.getType(building.type);
            if (!typeInfo) continue;

            // Check if ALL required inputs are connected via conveyor paths
            const conn = connectionCache[building.id] || {};
            const hasAllInputs = typeInfo.inputs.every(input => conn[input]);

            if (hasAllInputs) {
                // Produce at defined rate
                const productionMult = modifiers.productionMultiplier[building.type] || 1;
                const atpProduced = typeInfo.rate.production.atp * deltaSec * productionMult;
                state.resources.atp += atpProduced;

                // Generate waste
                const wasteMult = modifiers.wasteMultiplier || 1;
                state.resources.waste += typeInfo.wasteRate * deltaSec * wasteMult;

                // Mark as active for visual feedback
                building.active = true;
            } else {
                building.active = false;
            }
        }
    }

    /**
     * Check if building has nearby particle of type
     */
    function hasNearbyParticle(building, resourceType) {
        const typeInfo = Buildings.getType(building.type);
        const [width, height] = typeInfo.size;

        // Check all cells occupied by building and adjacent
        for (const particle of state.particles) {
            if (particle.type !== resourceType) continue;

            const dx = particle.x - building.x;
            const dy = particle.y - building.y;

            // Check if particle is at or adjacent to building
            if (dx >= -1 && dx <= width && dy >= -1 && dy <= height) {
                return true;
            }
        }
        return false;
    }

    /**
     * Consume a nearby particle of type
     */
    function consumeNearbyParticle(building, resourceType) {
        const typeInfo = Buildings.getType(building.type);
        const [width, height] = typeInfo.size;

        for (let i = 0; i < state.particles.length; i++) {
            const particle = state.particles[i];
            if (particle.type !== resourceType) continue;

            const dx = particle.x - building.x;
            const dy = particle.y - building.y;

            if (dx >= -1 && dx <= width && dy >= -1 && dy <= height) {
                state.particles.splice(i, 1);
                return;
            }
        }
    }

    /**
     * Spawn a resource particle
     */
    function spawnParticle(type, x, y) {
        state.particles.push({
            type,
            x: x + 0.5,
            y: y + 0.5,
            targetX: null,
            targetY: null,
            speed: 2 // cells per second
        });
    }

    /**
     * Update particle positions
     */
    function updateParticles(deltaSec) {
        for (let i = state.particles.length - 1; i >= 0; i--) {
            const particle = state.particles[i];

            // Find target (next cell in conveyor chain or organelle)
            const cellX = Math.floor(particle.x);
            const cellY = Math.floor(particle.y);
            const cell = state.grid.cells[cellY]?.[cellX];

            if (!cell || !cell.building) {
                // No building, remove particle
                state.particles.splice(i, 1);
                continue;
            }

            // For conveyors, move toward next cell
            if (cell.building.type === 'conveyor' || cell.building.type === 'splitter') {
                // Find connected output
                const next = findNextCell(cellX, cellY, cell.building);
                if (next) {
                    particle.targetX = next.x + 0.5;
                    particle.targetY = next.y + 0.5;
                } else {
                    // Dead end, remove
                    state.particles.splice(i, 1);
                    continue;
                }
            }

            // Move toward target
            if (particle.targetX !== null && particle.targetY !== null) {
                const dx = particle.targetX - particle.x;
                const dy = particle.targetY - particle.y;
                const dist = Math.sqrt(dx * dx + dy * dy);

                if (dist < 0.1) {
                    // Reached target
                    particle.x = particle.targetX;
                    particle.y = particle.targetY;
                    particle.targetX = null;
                    particle.targetY = null;
                } else {
                    // Move toward target
                    const speed = particle.speed * deltaSec;
                    particle.x += (dx / dist) * speed;
                    particle.y += (dy / dist) * speed;
                }
            }

            // Remove particles that are too old or out of bounds
            if (particle.x < -1 || particle.x > state.grid.width + 1 ||
                particle.y < -1 || particle.y > state.grid.height + 1) {
                state.particles.splice(i, 1);
            }
        }
    }

    /**
     * Find next cell in conveyor chain
     */
    function findNextCell(x, y, building) {
        // For conveyors, find connected output based on direction
        const dir = building.direction || 'right';
        const dirs = {
            up: { dx: 0, dy: -1 },
            down: { dx: 0, dy: 1 },
            left: { dx: -1, dy: 0 },
            right: { dx: 1, dy: 0 }
        };

        const d = dirs[dir];
        const nextX = x + d.dx;
        const nextY = y + d.dy;

        if (nextX >= 0 && nextX < state.grid.width &&
            nextY >= 0 && nextY < state.grid.height) {
            const nextCell = state.grid.cells[nextY][nextX];
            if (nextCell.building) {
                return { x: nextX, y: nextY };
            }
        }

        return null;
    }

    /**
     * Get total maintenance cost of all buildings
     */
    function getTotalBuildingMaintenance() {
        let total = 0;
        for (const building of state.buildings) {
            const typeInfo = Buildings.getType(building.type);
            if (typeInfo) {
                total += typeInfo.maintenance;
            }
        }
        return total;
    }

    /**
     * Check goal progress
     */
    function checkGoalProgress(modifiers) {
        const goal = state.levelConfig.goal;

        if (goal.type === 'accumulate') {
            if (goal.resource === 'atp') {
                state.goalProgress = state.resources.atp;
            } else if (goal.resource === 'foldedProtein' || goal.resource === 'foldedProteins') {
                state.goalProgress = state.resources.foldedProteins;
            }

            if (state.goalProgress >= goal.amount) {
                state.goalMet = true;
            }
        }
    }

    /**
     * Place a building
     * @param {string} type - Building type ID
     * @param {number} x - Grid X position
     * @param {number} y - Grid Y position
     * @param {boolean} isPreplaced - If true, don't charge resources
     * @returns {boolean} Success
     */
    function placeBuilding(type, x, y, isPreplaced = false) {
        const typeInfo = Buildings.getType(type);
        if (!typeInfo) return false;

        const [width, height] = typeInfo.size;

        // Check bounds
        if (x < 0 || x + width > state.grid.width ||
            y < 0 || y + height > state.grid.height) {
            return false;
        }

        // Check collision
        for (let dy = 0; dy < height; dy++) {
            for (let dx = 0; dx < width; dx++) {
                const cell = state.grid.cells[y + dy][x + dx];
                if (cell.building) {
                    return false; // Collision
                }
            }
        }

        // Check resources (unless preplaced)
        if (!isPreplaced) {
            if (state.resources.atp < typeInfo.cost.atp ||
                state.resources.foldedProteins < typeInfo.cost.proteins) {
                return false;
            }

            // Deduct cost
            state.resources.atp -= typeInfo.cost.atp;
            state.resources.foldedProteins -= typeInfo.cost.proteins;
        }

        // Create building with unique ID
        const building = {
            id: `b_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
            type,
            x,
            y,
            width,
            height,
            direction: 'right', // Default direction for conveyors
            active: false,
            isPreplaced
        };

        state.buildings.push(building);

        // Mark connections for rebuild
        connectionsDirty = true;

        // Mark cells as occupied
        for (let dy = 0; dy < height; dy++) {
            for (let dx = 0; dx < width; dx++) {
                state.grid.cells[y + dy][x + dx].building = building;
            }
        }

        // Auto-route: determine conveyor direction based on nearby ports/buildings
        if (type === 'conveyor' || type === 'splitter') {
            autoRouteConveyor(building);
        }

        GameAudio.playPlaceBuilding(type);
        return true;
    }

    /**
     * Auto-route conveyor direction based on context
     */
    function autoRouteConveyor(building) {
        const { x, y } = building;
        const dirs = ['up', 'down', 'left', 'right'];
        const offsets = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

        // Priority 1: On port cell - point toward organelle
        for (const port of state.ports) {
            if (port.cellX === x && port.cellY === y) {
                building.direction = findDirectionToOrganelle(x, y);
                return;
            }
        }

        // Priority 2: Adjacent to organelle - point toward it
        for (const dir of dirs) {
            const [dx, dy] = offsets[dir];
            const cell = state.grid.cells[y + dy]?.[x + dx];
            if (cell?.building && !isConveyorType(cell.building.type)) {
                building.direction = dir;
                return;
            }
        }

        // Priority 3: Adjacent conveyor pointing at us - continue chain
        for (const dir of dirs) {
            const [dx, dy] = offsets[dir];
            const cell = state.grid.cells[y + dy]?.[x + dx];
            if (cell?.building && isConveyorType(cell.building.type)) {
                if (conveyorPointsAt(cell.building, x, y)) {
                    // Continue in opposite direction
                    const opposite = { up: 'down', down: 'up', left: 'right', right: 'left' };
                    building.direction = opposite[dir];
                    return;
                }
            }
        }

        // Default: toward nearest organelle
        building.direction = findDirectionToOrganelle(x, y);
    }

    /**
     * Remove a building
     * @param {number} x - Grid X position
     * @param {number} y - Grid Y position
     * @returns {boolean} Success
     */
    function removeBuilding(x, y) {
        const cell = state.grid.cells[y]?.[x];
        if (!cell || !cell.building) return false;

        const building = cell.building;

        // Can't remove preplaced buildings
        if (building.isPreplaced) return false;

        // Remove from buildings array
        const index = state.buildings.indexOf(building);
        if (index >= 0) {
            state.buildings.splice(index, 1);
        }

        // Clear cells
        for (let dy = 0; dy < building.height; dy++) {
            for (let dx = 0; dx < building.width; dx++) {
                const c = state.grid.cells[building.y + dy]?.[building.x + dx];
                if (c) c.building = null;
            }
        }

        // Mark connections for rebuild
        connectionsDirty = true;

        GameAudio.playDeleteBuilding();
        return true;
    }

    /**
     * Set conveyor direction
     * @param {number} x - Grid X position
     * @param {number} y - Grid Y position
     * @param {string} direction - 'up', 'down', 'left', 'right'
     */
    function setConveyorDirection(x, y, direction) {
        const cell = state.grid.cells[y]?.[x];
        if (!cell || !cell.building) return;

        if (cell.building.type === 'conveyor' || cell.building.type === 'splitter') {
            cell.building.direction = direction;
        }
    }

    /**
     * Get current state for rendering
     */
    function getState() {
        return {
            ...state,
            wasteOverflow: state.resources.waste >= WASTE_CAP,
            wasteDanger: state.resources.waste >= WASTE_CAP * 0.8,
            wasteWarning: state.resources.waste >= WASTE_CAP * 0.5
        };
    }

    /**
     * Get cell at position
     */
    function getCell(x, y) {
        return state.grid.cells[y]?.[x] || null;
    }

    /**
     * Check if position is valid for building placement
     */
    function canPlace(type, x, y) {
        const typeInfo = Buildings.getType(type);
        if (!typeInfo) return false;

        const [width, height] = typeInfo.size;

        // Check bounds
        if (x < 0 || x + width > state.grid.width ||
            y < 0 || y + height > state.grid.height) {
            return false;
        }

        // Check collision
        for (let dy = 0; dy < height; dy++) {
            for (let dx = 0; dx < width; dx++) {
                const cell = state.grid.cells[y + dy]?.[x + dx];
                if (!cell || cell.building) {
                    return false;
                }
            }
        }

        // Check resources
        return state.resources.atp >= typeInfo.cost.atp &&
               state.resources.foldedProteins >= typeInfo.cost.proteins;
    }

    return {
        init,
        start,
        pause,
        resume,
        stop,
        tick,
        placeBuilding,
        removeBuilding,
        setConveyorDirection,
        getState,
        getCell,
        canPlace,
        markConnectionsDirty,
        WASTE_CAP
    };
})();

window.Simulation = Simulation;
