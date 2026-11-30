const Cast = require('../util/cast');
const {fetchWithTimeout} = require('../util/fetch-with-timeout');
const log = require('../util/log');

const QUANTUM_API_URL = 'https://quantum-backend-production-3180.up.railway.app';

// API 요청 타임아웃 (30초)
const SERVER_TIMEOUT_MS = 30000;

// Same formats the backend histogram reads: {"0": 49, "1": 51}, "state 0: 49, state 1: 51",
// "0: 49번, 1: 51번", "0: 49, 1: 51" and the older "|0>: 49".
const RESULT_PATTERN = /(?:state\s+([01]+)|\|([01]+)>|\b([01]+))\s*:\s*(\d+)/g;

/**
 * @param {string} data - text passed to the histogram block
 * @returns {?object} counts by state, or null if the text can't be read
 */
const parseCounts = data => {
    const text = data.trim();
    if (text.startsWith('{')) {
        try {
            const parsed = JSON.parse(text.replace(/'/g, '"'));
            const counts = {};
            for (const state of Object.keys(parsed)) {
                const count = Number(parsed[state]);
                if (!/^[01]+$/.test(state) || !Number.isFinite(count)) return null;
                counts[state] = count;
            }
            return Object.keys(counts).length ? counts : null;
        } catch (e) {
            return null;
        }
    }
    const counts = {};
    for (const match of text.matchAll(RESULT_PATTERN)) {
        counts[match[1] || match[2] || match[3]] = Number(match[4]);
    }
    return Object.keys(counts).length ? counts : null;
};

class Scratch3VisualizationBlocks {
    constructor (runtime) {
        this.runtime = runtime;
    }

    getPrimitives () {
        return {
            visualization_histogram: this.histogram.bind(this),
            visualization_circuitDiagram: this.circuitDiagram.bind(this)
        };
    }

    histogram (args) {
        const data = Cast.toString(args.DATA);

        if (!data || data.trim() === '') {
            log.warn('Visualization: No data provided');
            return;
        }

        const counts = parseCounts(data);
        if (!counts) return this.serverHistogram(data);

        // When the data is the last run's result, show that run (every state, not just the top 5
        // listed by "get result") and let the modal replay its shots one by one.
        const circuit = this.runtime.quantumCircuit || {};
        const isLastRun = circuit.counts && Object.keys(counts).every(state => circuit.counts[state] === counts[state]);

        // Return a Promise to wait until the modal is closed
        return new Promise(resolve => {
            this.runtime.emit('VISUALIZATION_SHOW', {
                histogram: {
                    counts: isLastRun ? Object.assign({}, circuit.counts) : counts,
                    sequence: isLastRun ? (circuit.shotsDetail || []).slice() : []
                },
                onClose: resolve,
                type: 'histogram'
            });
            // The teacher dashboard stores a picture, so still ask the server to draw one.
            this.fetchHistogramImage(data).then(imageData => {
                if (imageData) this.runtime.emit('VISUALIZATION_SAVE', {imageData, type: 'histogram'});
            });
        });
    }

    // Data the client can't read (e.g. arbitrary text): fall back to the server-drawn picture.
    serverHistogram (data) {
        return new Promise(resolve => {
            this.fetchHistogramImage(data).then(imageData => {
                if (!imageData) return resolve();
                // Emit event to show visualization modal
                // Pass the resolve callback so the modal can call it when closed
                this.runtime.emit('VISUALIZATION_SHOW', {
                    imageData: imageData,
                    onClose: resolve,
                    type: 'histogram'
                });
            });
        });
    }

    fetchHistogramImage (data) {
        return fetchWithTimeout(`${QUANTUM_API_URL}/api/visualization/histogram`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({data: data})
        }, SERVER_TIMEOUT_MS)
            .then(response => {
                if (!response.ok) {
                    throw new Error(`HTTP error: ${response.status}`);
                }
                return response.json();
            })
            .then(result => {
                if (result.success && result.image_base64) {
                    log.log('Visualization: Histogram generated successfully');
                    return result.image_base64;
                }
                log.warn(`Visualization error: ${result.error || 'Unknown error'}`);
                return null;
            })
            .catch(error => {
                log.warn(`Visualization API error: ${error.message}`);
                return null;
            });
    }

    circuitDiagram () {
        // Get circuit blocks from runtime (shared by quantum blocks)
        const quantumCircuit = this.runtime.quantumCircuit;

        if (!quantumCircuit || !quantumCircuit.blocks || quantumCircuit.blocks.length === 0) {
            log.warn('Visualization: No circuit to draw. Create a circuit first.');
            return Promise.resolve();
        }
        if (quantumCircuit.error) {
            // The circuit failed validation (e.g. a misplaced prepare block): don't draw it.
            log.warn(`Visualization: Circuit has an error: ${quantumCircuit.error}`);
            return Promise.resolve();
        }

        return new Promise(resolve => {
            fetchWithTimeout(`${QUANTUM_API_URL}/api/visualization/circuit-diagram`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({blocks: quantumCircuit.blocks})
            }, SERVER_TIMEOUT_MS)
                .then(response => {
                    if (!response.ok) {
                        throw new Error(`HTTP error: ${response.status}`);
                    }
                    return response.json();
                })
                .then(result => {
                    if (result.success && result.image_base64) {
                        log.log('Visualization: Circuit diagram generated successfully');
                        if (this.runtime) {
                            this.runtime.emit('VISUALIZATION_SHOW', {
                                imageData: result.image_base64,
                                onClose: resolve,
                                type: 'circuit'
                            });
                        } else {
                            resolve();
                        }
                    } else {
                        log.warn(`Visualization error: ${result.error || 'Unknown error'}`);
                        resolve();
                    }
                })
                .catch(error => {
                    log.warn(`Visualization API error: ${error.message}`);
                    resolve();
                });
        });
    }
}

module.exports = Scratch3VisualizationBlocks;
