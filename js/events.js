/**
 * Events - Event system for Cell Conveyor
 * Handles timed events that modify gameplay
 */

const Events = (function() {
    'use strict';

    /**
     * Event type definitions
     */
    const EventTypes = {
        exercise: {
            id: 'exercise',
            name: { en: 'Exercise', cs: 'Cviceni' },
            description: { en: 'Base maintenance +3 ATP/sec', cs: 'Zakladni udrzba +3 ATP/s' },
            color: '#ff6666',
            modifiers: {
                maintenanceBonus: 3
            }
        },
        meal: {
            id: 'meal',
            name: { en: 'Meal', cs: 'Jidlo' },
            description: { en: 'Glucose & Amino Acid input x2', cs: 'Glukoza a aminokyseliny vstup x2' },
            color: '#66ff66',
            modifiers: {
                inputMultiplier: {
                    glucose: 2,
                    aminoAcid: 2
                }
            }
        },
        fasting: {
            id: 'fasting',
            name: { en: 'Fasting', cs: 'Hladoveni' },
            description: { en: 'All inputs halved', cs: 'Vsechny vstupy polovicni' },
            color: '#ffaa00',
            modifiers: {
                inputMultiplier: {
                    all: 0.5
                }
            }
        },
        completeFast: {
            id: 'completeFast',
            name: { en: 'Complete Fast', cs: 'Uplny pust' },
            description: { en: 'All inputs stopped', cs: 'Vsechny vstupy zastaveny' },
            color: '#ff4444',
            modifiers: {
                inputMultiplier: {
                    all: 0
                }
            }
        },
        toxin: {
            id: 'toxin',
            name: { en: 'Toxin Exposure', cs: 'Expozice toxinu' },
            description: { en: 'Waste generation x2', cs: 'Produkce odpadu x2' },
            color: '#884488',
            modifiers: {
                wasteMultiplier: 2
            }
        },
        lowOxygen: {
            id: 'lowOxygen',
            name: { en: 'Low Oxygen', cs: 'Nizky kyslik' },
            description: { en: 'Oxygen input halved', cs: 'Vstup kysliku polovicni' },
            color: '#6688ff',
            modifiers: {
                inputMultiplier: {
                    oxygen: 0.5
                }
            }
        },
        growthSignal: {
            id: 'growthSignal',
            name: { en: 'Growth Signal', cs: 'Signal rustu' },
            description: { en: 'Ribosome output x2', cs: 'Vystup ribosomu x2' },
            color: '#88ff88',
            modifiers: {
                productionMultiplier: {
                    ribosome: 2
                }
            }
        },
        heatStress: {
            id: 'heatStress',
            name: { en: 'Heat Stress', cs: 'Tepelny stres' },
            description: { en: 'ER efficiency halved, Waste x2', cs: 'Efektivita ER polovicni, Odpad x2' },
            color: '#ff8844',
            modifiers: {
                productionMultiplier: {
                    er: 0.5
                },
                wasteMultiplier: 2
            }
        },
        hormoneSignal: {
            id: 'hormoneSignal',
            name: { en: 'Hormone Signal', cs: 'Hormonalni signal' },
            description: { en: 'Export Proteins count x2', cs: 'Exportni proteiny pocitaji x2' },
            color: '#ff66ff',
            modifiers: {
                goalMultiplier: {
                    exportProtein: 2
                }
            }
        },
        megaMeal: {
            id: 'megaMeal',
            name: { en: 'Mega Meal', cs: 'Velke jidlo' },
            description: { en: 'All inputs x3', cs: 'Vsechny vstupy x3' },
            color: '#00ff00',
            modifiers: {
                inputMultiplier: {
                    all: 3
                }
            }
        }
    };

    /**
     * Event Manager class
     * Handles event scheduling and modifier application
     */
    class EventManager {
        constructor(eventSchedule = []) {
            this.schedule = eventSchedule.map(e => ({
                ...e,
                typeInfo: EventTypes[e.type],
                active: false,
                ended: false
            }));
            this.activeEvents = [];
        }

        /**
         * Update event states based on elapsed time
         * @param {number} elapsedTime - Elapsed time in seconds
         * @returns {Object} { started: [], ended: [] }
         */
        update(elapsedTime) {
            const started = [];
            const ended = [];

            for (const event of this.schedule) {
                // Check if event should start
                if (!event.active && !event.ended && elapsedTime >= event.startTime) {
                    event.active = true;
                    this.activeEvents.push(event);
                    started.push(event);
                }

                // Check if event should end
                if (event.active && elapsedTime >= event.startTime + event.duration) {
                    event.active = false;
                    event.ended = true;
                    this.activeEvents = this.activeEvents.filter(e => e !== event);
                    ended.push(event);
                }
            }

            return { started, ended };
        }

        /**
         * Get current active modifiers
         * @returns {Object}
         */
        getModifiers() {
            const modifiers = {
                maintenanceBonus: 0,
                inputMultiplier: {},
                productionMultiplier: {},
                wasteMultiplier: 1,
                goalMultiplier: {}
            };

            for (const event of this.activeEvents) {
                const mods = event.typeInfo.modifiers;

                if (mods.maintenanceBonus) {
                    modifiers.maintenanceBonus += mods.maintenanceBonus;
                }

                if (mods.inputMultiplier) {
                    if (mods.inputMultiplier.all !== undefined) {
                        // Apply to all inputs
                        for (const key of ['glucose', 'oxygen', 'aminoAcid']) {
                            modifiers.inputMultiplier[key] = (modifiers.inputMultiplier[key] || 1) * mods.inputMultiplier.all;
                        }
                    } else {
                        // Apply to specific inputs
                        for (const [key, value] of Object.entries(mods.inputMultiplier)) {
                            modifiers.inputMultiplier[key] = (modifiers.inputMultiplier[key] || 1) * value;
                        }
                    }
                }

                if (mods.productionMultiplier) {
                    for (const [key, value] of Object.entries(mods.productionMultiplier)) {
                        modifiers.productionMultiplier[key] = (modifiers.productionMultiplier[key] || 1) * value;
                    }
                }

                if (mods.wasteMultiplier) {
                    modifiers.wasteMultiplier *= mods.wasteMultiplier;
                }

                if (mods.goalMultiplier) {
                    for (const [key, value] of Object.entries(mods.goalMultiplier)) {
                        modifiers.goalMultiplier[key] = (modifiers.goalMultiplier[key] || 1) * value;
                    }
                }
            }

            return modifiers;
        }

        /**
         * Get input multiplier for a specific resource
         * @param {string} resourceType - Resource type ID
         * @returns {number}
         */
        getInputMultiplier(resourceType) {
            const modifiers = this.getModifiers();
            return modifiers.inputMultiplier[resourceType] || 1;
        }

        /**
         * Get production multiplier for a specific organelle
         * @param {string} organelleType - Organelle type ID
         * @returns {number}
         */
        getProductionMultiplier(organelleType) {
            const modifiers = this.getModifiers();
            return modifiers.productionMultiplier[organelleType] || 1;
        }

        /**
         * Get all scheduled events for display
         * @returns {Array}
         */
        getSchedule() {
            return this.schedule;
        }

        /**
         * Get upcoming events (not yet started)
         * @param {number} elapsedTime - Current elapsed time
         * @returns {Array}
         */
        getUpcomingEvents(elapsedTime) {
            return this.schedule.filter(e => !e.active && !e.ended && e.startTime > elapsedTime);
        }

        /**
         * Reset event manager
         */
        reset() {
            for (const event of this.schedule) {
                event.active = false;
                event.ended = false;
            }
            this.activeEvents = [];
        }
    }

    /**
     * Get event type info
     * @param {string} typeId - Event type ID
     * @returns {Object|null}
     */
    function getEventType(typeId) {
        return EventTypes[typeId] || null;
    }

    /**
     * Format time for display
     * @param {number} seconds - Time in seconds
     * @returns {string} Formatted time (M:SS)
     */
    function formatTime(seconds) {
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    }

    return {
        EventTypes,
        EventManager,
        getEventType,
        formatTime
    };
})();

window.Events = Events;
