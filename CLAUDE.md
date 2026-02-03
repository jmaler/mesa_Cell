# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Cell Conveyor is a web-based factory-building puzzle game where players construct cellular logistics networks. Players place organelles on a grid and connect them with conveyor belts to process resources through biological pipelines. Built for the Mesa educational games portal.

## Development Commands

```bash
# Start development server (Windows)
dev.bat

# Manual start (any platform)
python -m http.server 3000
# Then open http://localhost:3000
```

No build step required - pure vanilla JavaScript served directly.

## Architecture

### Module Loading Order (from index.html)
All modules use the IIFE pattern with global exports. Load order matters:

1. **Mesa SDK** (`sdk/mesa-sdk.js`) - Portal integration, cloud saves, leaderboards
2. **GameAudio** (`js/audio.js`) - Web Audio API sound generation
3. **Buildings** (`js/buildings.js`) - Building type definitions and properties
4. **Levels** (`js/levels.js`) - Level configurations across 6 worlds
5. **Events** (`js/events.js`) - Dynamic gameplay events (Exercise, Meal, etc.)
6. **Simulation** (`js/simulation.js`) - Core resource flow engine, tick system
7. **Storage** (`js/storage.js`) - Mesa SDK wrapper for progress persistence
8. **Game** (`js/game.js`) - Canvas rendering, input handling, game loop
9. **UI** (`js/ui.js`) - Screen management, DOM updates
10. **Main** (`js/main.js`) - Application initialization

### Key Systems

**Resource Flow:** Input ports → Conveyors → Organelles → Export ports. Simulation runs at 10 ticks/second with connectivity-based production.

**Rendering:** Single HTML5 Canvas with requestAnimationFrame loop. Layers: grid → buildings → resource particles.

**Persistence:** Mesa SDK cloud saves with localStorage fallback. Key: `cell_conveyor_progress`.

### Module Pattern
Each module follows this structure:
```javascript
const ModuleName = (function() {
    'use strict';
    let privateState = {};
    return {
        init: function() { },
        // public methods
    };
})();
```

## Mesa SDK Integration

- Runs in Mesa portal iframe or standalone (auto-detects)
- Cloud saves via `Mesa.data.set/get()`
- Leaderboards via `Mesa.leaderboard.submit/get()`
- Audio muting via `Mesa.on('mute')` event
- See `sdk/mesa-sdk-llm-integration.md` for full API

## Internationalization

Partial i18n support (English, Czech). Translations are inline objects:
```javascript
name: { en: 'Energy', cs: 'Energie' }
```

## Adding Content

**New Level:** Add to `Levels.levelData` in `js/levels.js` with ports, grid size, goal, unlock requirements.

**New Event:** Add to `Events.EventTypes` in `js/events.js` with modifiers and colors.

**New Building:** Add to `Buildings.BuildingData` in `js/buildings.js` with cost, rates, connections.

## Debugging

- Mesa SDK logs: `[Mesa SDK]` prefix
- Game logs: `[Cell Conveyor]` prefix
- DevTools Network tab shows Mesa postMessage communications
