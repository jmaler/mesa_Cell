/**
 * Audio System - Web Audio API procedural sound effects
 * All sounds generated programmatically - no audio files needed
 */

const GameAudio = (function() {
    'use strict';

    let audioContext = null;
    let masterGain = null;

    /**
     * Initialize audio system
     */
    function init() {
        try {
            audioContext = new (window.AudioContext || window.webkitAudioContext)();
            masterGain = audioContext.createGain();
            masterGain.connect(audioContext.destination);
            masterGain.gain.value = 0.3;
        } catch (e) {
            console.warn('[Audio] Web Audio API not supported');
        }
    }

    /**
     * Check if audio is muted (via Mesa SDK)
     */
    function isMuted() {
        return typeof Mesa !== 'undefined' && Mesa.audio && Mesa.audio.isMuted();
    }

    /**
     * Ensure audio context is ready
     */
    function ensureContext() {
        if (!audioContext) {
            init();
        }
        if (audioContext && audioContext.state === 'suspended') {
            audioContext.resume();
        }
        return audioContext !== null;
    }

    /**
     * Play building placement sound
     * @param {string} buildingType - Type of building placed
     */
    function playPlaceBuilding(buildingType) {
        if (isMuted() || !ensureContext()) return;

        const osc = audioContext.createOscillator();
        const gain = audioContext.createGain();

        osc.connect(gain);
        gain.connect(masterGain);

        // Higher pitch for cheaper buildings, lower for expensive
        const pitchMap = {
            conveyor: 600,
            splitter: 550,
            merger: 550,
            mitochondria: 400,
            ribosome: 380,
            er: 350,
            golgi: 320,
            lysosome: 450,
            vacuole: 380
        };

        const freq = pitchMap[buildingType] || 500;
        osc.frequency.value = freq;
        osc.type = 'sine';

        const now = audioContext.currentTime;
        gain.gain.setValueAtTime(0.4, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);

        // Quick pitch bend up
        osc.frequency.setValueAtTime(freq * 0.8, now);
        osc.frequency.exponentialRampToValueAtTime(freq, now + 0.05);

        osc.start(now);
        osc.stop(now + 0.12);
    }

    /**
     * Play building deletion sound
     */
    function playDeleteBuilding() {
        if (isMuted() || !ensureContext()) return;

        const osc = audioContext.createOscillator();
        const gain = audioContext.createGain();

        osc.connect(gain);
        gain.connect(masterGain);

        osc.frequency.value = 400;
        osc.type = 'sine';

        const now = audioContext.currentTime;
        gain.gain.setValueAtTime(0.3, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);

        // Descending pitch
        osc.frequency.setValueAtTime(400, now);
        osc.frequency.exponentialRampToValueAtTime(200, now + 0.15);

        osc.start(now);
        osc.stop(now + 0.15);
    }

    /**
     * Play resource production sound
     * @param {string} resourceType - Type of resource produced
     */
    function playResourceProduced(resourceType) {
        if (isMuted() || !ensureContext()) return;

        const osc = audioContext.createOscillator();
        const gain = audioContext.createGain();

        osc.connect(gain);
        gain.connect(masterGain);

        // Different pitches for different resources
        const pitchMap = {
            atp: 1200,
            rawProtein: 900,
            foldedProtein: 1000,
            exportProtein: 1100,
            enzyme: 800
        };

        const freq = pitchMap[resourceType] || 1000;
        osc.frequency.value = freq;
        osc.type = 'sine';

        const now = audioContext.currentTime;
        gain.gain.setValueAtTime(0.15, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.08);

        osc.start(now);
        osc.stop(now + 0.08);
    }

    /**
     * Play event start sound - alert tone
     */
    function playEventStart() {
        if (isMuted() || !ensureContext()) return;

        const notes = [440, 550];
        const duration = 0.15;

        notes.forEach((freq, i) => {
            const osc = audioContext.createOscillator();
            const gain = audioContext.createGain();

            osc.connect(gain);
            gain.connect(masterGain);

            osc.frequency.value = freq;
            osc.type = 'sine';

            const startTime = audioContext.currentTime + (i * duration);
            gain.gain.setValueAtTime(0.25, startTime);
            gain.gain.exponentialRampToValueAtTime(0.01, startTime + duration);

            osc.start(startTime);
            osc.stop(startTime + duration + 0.05);
        });
    }

    /**
     * Play event end sound - resolution tone
     */
    function playEventEnd() {
        if (isMuted() || !ensureContext()) return;

        const notes = [550, 440];
        const duration = 0.12;

        notes.forEach((freq, i) => {
            const osc = audioContext.createOscillator();
            const gain = audioContext.createGain();

            osc.connect(gain);
            gain.connect(masterGain);

            osc.frequency.value = freq;
            osc.type = 'sine';

            const startTime = audioContext.currentTime + (i * duration);
            gain.gain.setValueAtTime(0.2, startTime);
            gain.gain.exponentialRampToValueAtTime(0.01, startTime + duration);

            osc.start(startTime);
            osc.stop(startTime + duration + 0.05);
        });
    }

    /**
     * Play goal progress tick
     */
    function playGoalTick() {
        if (isMuted() || !ensureContext()) return;

        const osc = audioContext.createOscillator();
        const gain = audioContext.createGain();

        osc.connect(gain);
        gain.connect(masterGain);

        osc.frequency.value = 800;
        osc.type = 'sine';

        const now = audioContext.currentTime;
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.03);

        osc.start(now);
        osc.stop(now + 0.03);
    }

    /**
     * Play victory sound - ascending arpeggio with chord
     */
    function playVictory() {
        if (isMuted() || !ensureContext()) return;

        const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
        const duration = 0.12;

        // Arpeggio
        notes.forEach((freq, i) => {
            const osc = audioContext.createOscillator();
            const gain = audioContext.createGain();

            osc.connect(gain);
            gain.connect(masterGain);

            osc.frequency.value = freq;
            osc.type = 'sine';

            const startTime = audioContext.currentTime + (i * duration);
            gain.gain.setValueAtTime(0, startTime);
            gain.gain.linearRampToValueAtTime(0.3, startTime + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.01, startTime + duration + 0.1);

            osc.start(startTime);
            osc.stop(startTime + duration + 0.15);
        });

        // Final chord
        setTimeout(() => {
            if (isMuted() || !ensureContext()) return;

            const chordFreqs = [523.25, 659.25, 783.99];
            chordFreqs.forEach(freq => {
                const osc = audioContext.createOscillator();
                const gain = audioContext.createGain();

                osc.connect(gain);
                gain.connect(masterGain);

                osc.frequency.value = freq;
                osc.type = 'triangle';

                const now = audioContext.currentTime;
                gain.gain.setValueAtTime(0.2, now);
                gain.gain.exponentialRampToValueAtTime(0.01, now + 0.5);

                osc.start(now);
                osc.stop(now + 0.5);
            });
        }, notes.length * duration * 1000);
    }

    /**
     * Play warning sound - low pulse
     */
    function playWarning() {
        if (isMuted() || !ensureContext()) return;

        const osc = audioContext.createOscillator();
        const gain = audioContext.createGain();

        osc.connect(gain);
        gain.connect(masterGain);

        osc.frequency.value = 150;
        osc.type = 'sawtooth';

        const now = audioContext.currentTime;
        gain.gain.setValueAtTime(0.15, now);

        // Pulsing effect
        for (let i = 0; i < 3; i++) {
            const t = now + i * 0.2;
            gain.gain.setValueAtTime(0.15, t);
            gain.gain.setValueAtTime(0.05, t + 0.1);
        }
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.6);

        osc.start(now);
        osc.stop(now + 0.6);
    }

    /**
     * Play error sound - buzzer
     */
    function playError() {
        if (isMuted() || !ensureContext()) return;

        const osc = audioContext.createOscillator();
        const gain = audioContext.createGain();

        osc.connect(gain);
        gain.connect(masterGain);

        osc.frequency.value = 150;
        osc.type = 'sawtooth';

        const now = audioContext.currentTime;
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);

        osc.start(now);
        osc.stop(now + 0.15);
    }

    /**
     * Play UI click sound - soft pop
     */
    function playUIClick() {
        if (isMuted() || !ensureContext()) return;

        const osc = audioContext.createOscillator();
        const gain = audioContext.createGain();

        osc.connect(gain);
        gain.connect(masterGain);

        osc.frequency.value = 800;
        osc.type = 'sine';

        const now = audioContext.currentTime;
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.05);

        // Quick frequency drop for pop effect
        osc.frequency.setValueAtTime(800, now);
        osc.frequency.exponentialRampToValueAtTime(400, now + 0.05);

        osc.start(now);
        osc.stop(now + 0.06);
    }

    /**
     * Play unlock sound - sparkle/chime
     */
    function playUnlock() {
        if (isMuted() || !ensureContext()) return;

        const frequencies = [1200, 1500, 1800, 2400];

        frequencies.forEach((freq, i) => {
            const osc = audioContext.createOscillator();
            const gain = audioContext.createGain();

            osc.connect(gain);
            gain.connect(masterGain);

            osc.frequency.value = freq;
            osc.type = 'sine';

            const startTime = audioContext.currentTime + (i * 0.05);
            gain.gain.setValueAtTime(0.15, startTime);
            gain.gain.exponentialRampToValueAtTime(0.01, startTime + 0.3);

            osc.start(startTime);
            osc.stop(startTime + 0.35);
        });
    }

    // Initialize on first user interaction
    function initOnInteraction() {
        if (!audioContext) {
            init();
        }
        document.removeEventListener('click', initOnInteraction);
        document.removeEventListener('touchstart', initOnInteraction);
    }

    document.addEventListener('click', initOnInteraction);
    document.addEventListener('touchstart', initOnInteraction);

    return {
        init,
        playPlaceBuilding,
        playDeleteBuilding,
        playResourceProduced,
        playEventStart,
        playEventEnd,
        playGoalTick,
        playVictory,
        playWarning,
        playError,
        playUIClick,
        playUnlock
    };
})();

window.GameAudio = GameAudio;
