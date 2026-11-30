import bindAll from 'lodash.bindall';
import PropTypes from 'prop-types';
import React from 'react';
import {injectIntl} from 'react-intl';
import styles from './animated-histogram.css';

// Same palette as the server-drawn histogram
const COLORS = ['#4C97FF', '#9966FF', '#FFAB19', '#40BF4A', '#FF6680', '#4CBFE6'];

// The first shots are added one at a time so students can follow each result;
// the rest speed up so even 1024 shots finish in a few seconds.
const SLOW_SHOTS = 10;
const SLOW_INTERVAL_MS = 300;
const FAST_DURATION_MS = 2500;

// Guide lines at a quarter, half, three quarters and all of the shots (only the top one is labeled)
const GRID_LINES = [0.25, 0.5, 0.75, 1];

const LABELS = {
    en: {
        shot: (shown, total) => `shot ${shown} of ${total}`,
        replay: 'Replay',
        skip: 'Show result'
    },
    ko: {
        shot: (shown, total) => `${total}번 중 ${shown}번째 실행`,
        replay: '다시 보기',
        skip: '바로 결과 보기'
    }
};

/**
 * @param {number} total - number of shots
 * @returns {Array<number>} time in ms, from the start, at which each shot is added
 */
const shotTimes = total => {
    const times = [];
    const slow = Math.min(SLOW_SHOTS, total);
    for (let i = 0; i < slow; i++) times.push((i + 1) * SLOW_INTERVAL_MS);
    const fastShots = total - slow;
    for (let i = 1; i <= fastShots; i++) {
        // sqrt eases in: later frames add more shots each
        times.push((slow * SLOW_INTERVAL_MS) + (FAST_DURATION_MS * Math.sqrt(i / fastShots)));
    }
    return times;
};

class AnimatedHistogram extends React.Component {
    constructor (props) {
        super(props);
        bindAll(this, [
            'handleReplay',
            'handleSkip',
            'step'
        ]);
        this.times = shotTimes(props.sequence.length);
        this.frame = null;
        this.state = this.emptyState();
    }
    componentDidMount () {
        this.start();
    }
    componentWillUnmount () {
        cancelAnimationFrame(this.frame);
    }
    emptyState () {
        // Without a shot sequence there is nothing to replay: show the final counts.
        if (this.props.sequence.length === 0) {
            return {counts: this.props.counts, shown: 0, lastState: null};
        }
        return {counts: {}, shown: 0, lastState: null};
    }
    start () {
        cancelAnimationFrame(this.frame);
        this.setState(this.emptyState());
        if (this.props.sequence.length === 0) return;
        this.startTime = performance.now();
        this.frame = requestAnimationFrame(this.step);
    }
    step (now) {
        const {sequence} = this.props;
        const elapsed = now - this.startTime;
        let shown = this.state.shown;
        const counts = Object.assign({}, this.state.counts);
        while (shown < sequence.length && this.times[shown] <= elapsed) {
            const state = sequence[shown];
            counts[state] = (counts[state] || 0) + 1;
            shown++;
        }
        if (shown !== this.state.shown) {
            this.setState({counts, shown, lastState: sequence[shown - 1]});
        }
        if (shown < sequence.length) this.frame = requestAnimationFrame(this.step);
    }
    handleReplay () {
        this.start();
    }
    handleSkip () {
        cancelAnimationFrame(this.frame);
        this.setState({counts: this.props.counts, shown: this.props.sequence.length, lastState: null});
    }
    render () {
        const {sequence, intl} = this.props;
        const {counts, shown, lastState} = this.state;
        const labels = LABELS[intl.locale && intl.locale.startsWith('ko') ? 'ko' : 'en'];
        const states = Object.keys(this.props.counts).sort();
        // The chart is a cup that holds every shot of the run: bars fill toward the full height,
        // so the final height of each bar is its share of the shots.
        const total = sequence.length || states.reduce((sum, state) => sum + this.props.counts[state], 0);
        const max = Math.max(1, total);
        const animating = sequence.length > 0 && shown < sequence.length;

        return (
            <div className={styles.histogram}>
                <div className={styles.chart}>
                    {GRID_LINES.map(fraction => (
                        <div
                            className={styles.gridLine}
                            key={fraction}
                            style={{bottom: `${fraction * 100}%`}}
                        >
                            {fraction === 1 && <span className={styles.gridLabel}>{max}</span>}
                        </div>
                    ))}
                    {states.map((state, i) => {
                        const count = counts[state] || 0;
                        return (
                            <div
                                className={styles.column}
                                key={state}
                            >
                                <div className={styles.track}>
                                    <div
                                        className={animating && state === lastState ?
                                            `${styles.bar} ${styles.latest}` : styles.bar}
                                        style={{
                                            height: `${(count / max) * 100}%`,
                                            // Keep a single shot visible even out of 1024
                                            minHeight: count > 0 ? '2px' : 0,
                                            backgroundColor: COLORS[i % COLORS.length]
                                        }}
                                    >
                                        <div className={styles.count}>{count}</div>
                                    </div>
                                </div>
                                <div className={styles.label}>{`state ${state}`}</div>
                            </div>
                        );
                    })}
                </div>
                {sequence.length > 0 && (
                    <div className={styles.footer}>
                        <span className={styles.progress}>{labels.shot(shown, sequence.length)}</span>
                        <button
                            className={styles.button}
                            onClick={animating ? this.handleSkip : this.handleReplay}
                        >
                            {animating ? labels.skip : labels.replay}
                        </button>
                    </div>
                )}
            </div>
        );
    }
}

AnimatedHistogram.propTypes = {
    counts: PropTypes.objectOf(PropTypes.number).isRequired,
    intl: PropTypes.shape({locale: PropTypes.string}).isRequired,
    // Measured state of each shot, in order; empty when only the totals are known
    sequence: PropTypes.arrayOf(PropTypes.string).isRequired
};

export default injectIntl(AnimatedHistogram);
