/**
 * Buildings - Building type definitions and behaviors
 */

const Buildings = (function() {
    'use strict';

    /**
     * Building type definitions
     * All buildings have: cost, size, maintenance
     * Organelles also have: inputs, outputs, rate, wasteRate
     */
    const Types = {
        conveyor: {
            id: 'conveyor',
            name: 'Conveyor',
            description: 'Transports resources between buildings',
            cost: { atp: 0, proteins: 0 },
            size: [1, 1],
            maintenance: 0,
            category: 'transport'
        },

        splitter: {
            id: 'splitter',
            name: 'Splitter',
            description: 'Splits resource flow into two directions',
            cost: { atp: 3, proteins: 0 },
            size: [1, 1],
            maintenance: 0,
            category: 'transport'
        },

        merger: {
            id: 'merger',
            name: 'Merger',
            description: 'Combines two resource flows into one',
            cost: { atp: 3, proteins: 0 },
            size: [1, 1],
            maintenance: 0,
            category: 'transport'
        },

        mitochondria: {
            id: 'mitochondria',
            name: 'Mitochondria',
            description: 'Converts glucose and oxygen into ATP',
            cost: { atp: 15, proteins: 3 },
            size: [2, 2],
            maintenance: 0,  // Disabled for MVP
            category: 'organelle',
            inputs: ['glucose', 'oxygen'],
            outputs: ['atp'],
            rate: {
                consumption: { glucose: 1, oxygen: 1 },
                production: { atp: 5 }
            },
            wasteRate: 1
        },

        ribosome: {
            id: 'ribosome',
            name: 'Ribosome',
            description: 'Converts amino acids into raw proteins',
            cost: { atp: 20, proteins: 5 },
            size: [1, 2],
            maintenance: 1,
            category: 'organelle',
            inputs: ['aminoAcid'],
            outputs: ['rawProtein'],
            atpConsumption: 2, // ATP per second when working
            rate: {
                consumption: { aminoAcid: 1 },
                production: { rawProtein: 1 }
            },
            wasteRate: 0.5
        },

        er: {
            id: 'er',
            name: 'Endoplasmic Reticulum',
            description: 'Folds raw proteins into folded proteins',
            cost: { atp: 25, proteins: 8 },
            size: [2, 3],
            maintenance: 1.5,
            category: 'organelle',
            inputs: ['rawProtein'],
            outputs: ['foldedProtein'],
            atpConsumption: 1,
            rate: {
                consumption: { rawProtein: 1 },
                production: { foldedProtein: 1 }
            },
            wasteRate: 0.5
        },

        golgi: {
            id: 'golgi',
            name: 'Golgi Apparatus',
            description: 'Converts folded proteins into export proteins or enzymes',
            cost: { atp: 30, proteins: 10 },
            size: [2, 2],
            maintenance: 2,
            category: 'organelle',
            inputs: ['foldedProtein'],
            outputs: ['exportProtein', 'enzyme'],
            atpConsumption: 2,
            rate: {
                // Export mode: 1 folded protein -> 1 export protein
                export: {
                    consumption: { foldedProtein: 1 },
                    production: { exportProtein: 1 },
                    atpCost: 2
                },
                // Enzyme mode: 3 folded proteins -> 1 enzyme
                enzyme: {
                    consumption: { foldedProtein: 3 },
                    production: { enzyme: 1 },
                    atpCost: 5
                }
            },
            wasteRate: 1
        },

        lysosome: {
            id: 'lysosome',
            name: 'Lysosome',
            description: 'Destroys waste to prevent cell shutdown',
            cost: { atp: 10, proteins: 2 },
            size: [1, 1],
            maintenance: 0.5,
            category: 'organelle',
            inputs: ['waste'],
            outputs: [],
            atpConsumption: 1,
            rate: {
                consumption: { waste: 5 },
                production: {}
            },
            wasteRate: 0
        },

        vacuole: {
            id: 'vacuole',
            name: 'Vacuole',
            description: 'Stores up to 50 units of any resource',
            cost: { atp: 20, proteins: 5 },
            size: [2, 2],
            maintenance: 0,
            category: 'organelle',
            capacity: 50,
            storedResource: null,
            storedAmount: 0
        }
    };

    /**
     * Resource type definitions
     */
    const Resources = {
        glucose: {
            id: 'glucose',
            name: 'Glucose',
            color: '#ffcc00',
            category: 'input'
        },
        oxygen: {
            id: 'oxygen',
            name: 'Oxygen',
            color: '#00ccff',
            category: 'input'
        },
        aminoAcid: {
            id: 'aminoAcid',
            name: 'Amino Acid',
            color: '#ff66cc',
            category: 'input'
        },
        atp: {
            id: 'atp',
            name: 'ATP',
            color: '#ffff00',
            category: 'currency'
        },
        rawProtein: {
            id: 'rawProtein',
            name: 'Raw Protein',
            color: '#9966ff',
            category: 'intermediate'
        },
        foldedProtein: {
            id: 'foldedProtein',
            name: 'Folded Protein',
            color: '#6699ff',
            category: 'intermediate'
        },
        exportProtein: {
            id: 'exportProtein',
            name: 'Export Protein',
            color: '#00ff88',
            category: 'goal'
        },
        enzyme: {
            id: 'enzyme',
            name: 'Enzyme',
            color: '#ff9900',
            category: 'boost'
        },
        waste: {
            id: 'waste',
            name: 'Waste',
            color: '#666655',
            category: 'constraint'
        }
    };

    /**
     * Get building type definition
     * @param {string} typeId - Building type ID
     * @returns {Object|null}
     */
    function getType(typeId) {
        return Types[typeId] || null;
    }

    /**
     * Get resource definition
     * @param {string} resourceId - Resource ID
     * @returns {Object|null}
     */
    function getResource(resourceId) {
        return Resources[resourceId] || null;
    }

    /**
     * Check if player can afford a building
     * @param {string} typeId - Building type ID
     * @param {Object} playerResources - { atp, proteins }
     * @returns {boolean}
     */
    function canAfford(typeId, playerResources) {
        const type = Types[typeId];
        if (!type) return false;

        return playerResources.atp >= type.cost.atp &&
               playerResources.proteins >= type.cost.proteins;
    }

    /**
     * Get list of available building types for a level
     * @param {Array<string>} availableTypes - Array of building type IDs
     * @returns {Array<Object>}
     */
    function getAvailableBuildings(availableTypes) {
        return availableTypes
            .map(id => Types[id])
            .filter(t => t !== undefined);
    }

    /**
     * Get all transport buildings
     * @returns {Array<Object>}
     */
    function getTransportBuildings() {
        return Object.values(Types).filter(t => t.category === 'transport');
    }

    /**
     * Get all organelle buildings
     * @returns {Array<Object>}
     */
    function getOrganelleBuildings() {
        return Object.values(Types).filter(t => t.category === 'organelle');
    }

    return {
        Types,
        Resources,
        getType,
        getResource,
        canAfford,
        getAvailableBuildings,
        getTransportBuildings,
        getOrganelleBuildings
    };
})();

window.Buildings = Buildings;
