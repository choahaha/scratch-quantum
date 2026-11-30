import bindAll from 'lodash.bindall';
import PropTypes from 'prop-types';
import React from 'react';
import VM from 'scratch-vm';

import {connect} from 'react-redux';

import {updateTargets} from '../reducers/targets';
import {updateBlockDrag} from '../reducers/block-drag';
import {updateMonitors} from '../reducers/monitors';
import {setProjectChanged, setProjectUnchanged} from '../reducers/project-changed';
import {setRunningState, setTurboState, setStartedState} from '../reducers/vm-status';
import {showExtensionAlert} from '../reducers/alerts';
import {updateMicIndicator} from '../reducers/mic-indicator';
import {openVisualizationModal} from '../reducers/modals';
import {setVisualizationData} from './visualization-state';
import {saveVisualizationToSupabase} from './save-visualization';
import {saveStudentScreen} from './save-student-screen.js';
import {supabase} from './supabase-client.js';
import dataURItoBlob from './data-uri-to-blob.js';

// Minimum gap between automatic green-flag saves (ms) to avoid spamming the
// dashboard when a student presses the green flag repeatedly.
const GREEN_FLAG_SAVE_THROTTLE_MS = 1000;

// When a sprite says/thinks something during a green-flag run, wait briefly so
// the renderer has drawn the speech bubble before we capture the screenshot.
const SAY_CAPTURE_DELAY_MS = 300;

/*
 * Higher Order Component to manage events emitted by the VM
 * @param {React.Component} WrappedComponent component to manage VM events for
 * @returns {React.Component} connected component with vm events bound to redux
 */
const vmListenerHOC = function (WrappedComponent) {
    class VMListener extends React.Component {
        constructor (props) {
            super(props);
            bindAll(this, [
                'handleKeyDown',
                'handleKeyUp',
                'handleProjectChanged',
                'handleTargetsUpdate',
                'handleVisualizationShow',
                'handleVisualizationSave',
                'handleGreenFlagStart',
                'handleRunStopAutoSave',
                'handleSayBubble',
                'ensureStudentScreenExists'
            ]);
            // Track green-flag runs so we can auto-save the program to the
            // dashboard once the run finishes (throttled).
            this.greenFlagSavePending = false;
            this.lastGreenFlagSaveTime = 0;
            // We have to start listening to the vm here rather than in
            // componentDidMount because the HOC mounts the wrapped component,
            // so the HOC componentDidMount triggers after the wrapped component
            // mounts.
            // If the wrapped component uses the vm in componentDidMount, then
            // we need to start listening before mounting the wrapped component.
            this.props.vm.on('targetsUpdate', this.handleTargetsUpdate);
            this.props.vm.on('MONITORS_UPDATE', this.props.onMonitorsUpdate);
            this.props.vm.on('BLOCK_DRAG_UPDATE', this.props.onBlockDragUpdate);
            this.props.vm.on('TURBO_MODE_ON', this.props.onTurboModeOn);
            this.props.vm.on('TURBO_MODE_OFF', this.props.onTurboModeOff);
            this.props.vm.on('PROJECT_RUN_START', this.props.onProjectRunStart);
            this.props.vm.on('PROJECT_RUN_STOP', this.props.onProjectRunStop);
            this.props.vm.on('PROJECT_CHANGED', this.handleProjectChanged);
            this.props.vm.on('RUNTIME_STARTED', this.props.onRuntimeStarted);
            this.props.vm.on('PROJECT_START', this.props.onGreenFlag);
            // Auto-save the program to the dashboard on green-flag runs.
            this.props.vm.on('PROJECT_START', this.handleGreenFlagStart);
            this.props.vm.on('PROJECT_RUN_STOP', this.handleRunStopAutoSave);
            this.props.vm.on('PERIPHERAL_CONNECTION_LOST_ERROR', this.props.onShowExtensionAlert);
            this.props.vm.on('MIC_LISTENING', this.props.onMicListeningUpdate);
            this.props.vm.runtime.on('VISUALIZATION_SHOW', this.handleVisualizationShow);
            this.props.vm.runtime.on('VISUALIZATION_SAVE', this.handleVisualizationSave);
            // Capture the screenshot while a speech bubble is on screen, so a
            // "say ... for N seconds" result is included in the dashboard image.
            this.props.vm.runtime.on('SAY', this.handleSayBubble);

        }
        componentDidMount () {
            if (this.props.attachKeyboardEvents) {
                document.addEventListener('keydown', this.handleKeyDown);
                document.addEventListener('keyup', this.handleKeyUp);
            }
            this.props.vm.postIOData('userData', {username: this.props.username});
        }
        componentDidUpdate (prevProps) {
            if (prevProps.username !== this.props.username) {
                this.props.vm.postIOData('userData', {username: this.props.username});
            }

            // Re-request a targets update when the shouldUpdateTargets state changes to true
            // i.e. when the editor transitions out of fullscreen/player only modes
            if (this.props.shouldUpdateTargets && !prevProps.shouldUpdateTargets) {
                this.props.vm.emitTargetsUpdate(false /* Emit the event, but do not trigger project change */);
            }
        }
        componentWillUnmount () {
            this.props.vm.removeListener('PERIPHERAL_CONNECTION_LOST_ERROR', this.props.onShowExtensionAlert);
            this.props.vm.runtime.removeListener('VISUALIZATION_SHOW', this.handleVisualizationShow);
            this.props.vm.runtime.removeListener('VISUALIZATION_SAVE', this.handleVisualizationSave);
            this.props.vm.runtime.removeListener('SAY', this.handleSayBubble);
            if (this.props.attachKeyboardEvents) {
                document.removeEventListener('keydown', this.handleKeyDown);
                document.removeEventListener('keyup', this.handleKeyUp);
            }
        }
        handleProjectChanged () {
            if (this.props.shouldUpdateProjectChanged && !this.props.projectChanged) {
                this.props.onProjectChanged();
            }
        }
        handleTargetsUpdate (data) {
            if (this.props.shouldUpdateTargets) {
                this.props.onTargetsUpdate(data);
            }
        }
        handleVisualizationShow (data) {
            // Store data in global state and open modal
            setVisualizationData(data.imageData, data.type, data.onClose, data.histogram);
            this.props.onOpenVisualizationModal();
            // A histogram drawn in the browser has no image yet; it is saved by VISUALIZATION_SAVE
            if (data.imageData) this.handleVisualizationSave(data);
        }
        handleVisualizationSave (data) {
            // Auto-save visualization to Supabase for admin dashboard
            if (this.props.authUserId && data.type) {
                saveVisualizationToSupabase(
                    this.props.authUserId,
                    this.props.authUsername,
                    data.type,
                    data.imageData
                );

                // Ensure student has a screen card in the gallery
                this.ensureStudentScreenExists();
            }
        }
        handleGreenFlagStart () {
            // Mark that the next run was triggered by the green flag, so we
            // save the program to the dashboard for this run.
            this.greenFlagSavePending = true;
        }
        // Save the current stage + blocks to the dashboard for a green-flag run.
        // Consumes the pending flag so a run produces at most one auto-save,
        // gated to students and throttled against rapid green-flag presses.
        // @param {number} delayMs - wait before capturing (lets a speech bubble render)
        triggerGreenFlagSave (delayMs) {
            if (!this.greenFlagSavePending) return;

            // Only students auto-save, and only when signed in.
            if (!this.props.isStudent || !this.props.authUserId) return;

            // Throttle repeated green-flag presses.
            const now = Date.now();
            if (now - this.lastGreenFlagSaveTime < GREEN_FLAG_SAVE_THROTTLE_MS) return;

            this.greenFlagSavePending = false;
            this.lastGreenFlagSaveTime = now;

            const save = () => saveStudentScreen({
                vm: this.props.vm,
                userId: this.props.authUserId,
                username: this.props.authUsername
            });
            if (delayMs > 0) {
                setTimeout(save, delayMs);
            } else {
                save();
            }
        }
        handleSayBubble (target, type, message) {
            // Ignore bubble clears (empty message) and non-green-flag runs.
            if (!this.greenFlagSavePending) return;
            if (typeof message !== 'string' || message.trim() === '') return;
            // Capture once the bubble has been drawn, while it is still visible.
            this.triggerGreenFlagSave(SAY_CAPTURE_DELAY_MS);
        }
        handleRunStopAutoSave () {
            // Fallback: if nothing was said during the run, capture at the end.
            this.triggerGreenFlagSave(0);
            // The run is over — never carry the pending flag into a later run
            // (e.g. one that was throttled, or a non-green-flag script).
            this.greenFlagSavePending = false;
        }
        async ensureStudentScreenExists () {
            const userId = this.props.authUserId;
            const username = this.props.authUsername;

            if (!userId || !username) return;

            try {
                // Check if student already has a screen
                const {data: existing} = await supabase
                    .from('student_screens')
                    .select('id')
                    .eq('user_id', userId)
                    .limit(1);

                // If already exists, do nothing
                if (existing && existing.length > 0) return;

                // Otherwise, capture current stage and create a screen
                const vm = this.props.vm;
                vm.renderer.requestSnapshot(async dataURI => {
                    try {
                        const blob = dataURItoBlob(dataURI);
                        const timestamp = Date.now();
                        const filePath = `${userId}/${timestamp}.png`;

                        await supabase.storage
                            .from('screenshots')
                            .upload(filePath, blob, {contentType: 'image/png'});

                        const {data: urlData} = supabase.storage
                            .from('screenshots')
                            .getPublicUrl(filePath);

                        await supabase
                            .from('student_screens')
                            .insert({
                                user_id: userId,
                                username: username,
                                screenshot_url: urlData.publicUrl
                            });

                        console.log('Auto-created student screen for visualization');
                    } catch (error) {
                        console.error('Error creating student screen:', error);
                    }
                });
                vm.renderer.draw();
            } catch (error) {
                console.error('Error checking student screen:', error);
            }
        }
        handleKeyDown (e) {
            // Don't capture keys intended for Blockly inputs.
            if (e.target !== document && e.target !== document.body) return;

            const key = (!e.key || e.key === 'Dead') ? e.keyCode : e.key;
            this.props.vm.postIOData('keyboard', {
                key: key,
                isDown: true
            });

            // Prevent space/arrow key from scrolling the page.
            if (e.keyCode === 32 || // 32=space
                (e.keyCode >= 37 && e.keyCode <= 40)) { // 37, 38, 39, 40 are arrows
                e.preventDefault();
            }
        }
        handleKeyUp (e) {
            // Always capture up events,
            // even those that have switched to other targets.
            const key = (!e.key || e.key === 'Dead') ? e.keyCode : e.key;
            this.props.vm.postIOData('keyboard', {
                key: key,
                isDown: false
            });

            // E.g., prevent scroll.
            if (e.target !== document && e.target !== document.body) {
                e.preventDefault();
            }
        }
        render () {
            const {
                /* eslint-disable no-unused-vars */
                attachKeyboardEvents,
                projectChanged,
                shouldUpdateTargets,
                shouldUpdateProjectChanged,
                onBlockDragUpdate,
                onGreenFlag,
                onKeyDown,
                onKeyUp,
                onMicListeningUpdate,
                onMonitorsUpdate,
                onTargetsUpdate,
                onProjectChanged,
                onProjectRunStart,
                onProjectRunStop,
                onProjectSaved,
                onRuntimeStarted,
                onTurboModeOff,
                onTurboModeOn,
                onShowExtensionAlert,
                onOpenVisualizationModal,
                /* eslint-enable no-unused-vars */
                ...props
            } = this.props;
            return <WrappedComponent {...props} />;
        }
    }
    VMListener.propTypes = {
        attachKeyboardEvents: PropTypes.bool,
        authUserId: PropTypes.string,
        authUsername: PropTypes.string,
        isStudent: PropTypes.bool,
        onBlockDragUpdate: PropTypes.func.isRequired,
        onGreenFlag: PropTypes.func,
        onKeyDown: PropTypes.func,
        onKeyUp: PropTypes.func,
        onMicListeningUpdate: PropTypes.func.isRequired,
        onMonitorsUpdate: PropTypes.func.isRequired,
        onProjectChanged: PropTypes.func.isRequired,
        onProjectRunStart: PropTypes.func.isRequired,
        onProjectRunStop: PropTypes.func.isRequired,
        onProjectSaved: PropTypes.func.isRequired,
        onRuntimeStarted: PropTypes.func.isRequired,
        onShowExtensionAlert: PropTypes.func.isRequired,
        onOpenVisualizationModal: PropTypes.func.isRequired,
        onTargetsUpdate: PropTypes.func.isRequired,
        onTurboModeOff: PropTypes.func.isRequired,
        onTurboModeOn: PropTypes.func.isRequired,
        projectChanged: PropTypes.bool,
        shouldUpdateTargets: PropTypes.bool,
        shouldUpdateProjectChanged: PropTypes.bool,
        username: PropTypes.string,
        vm: PropTypes.instanceOf(VM).isRequired
    };
    VMListener.defaultProps = {
        attachKeyboardEvents: true,
        onGreenFlag: () => ({})
    };
    const mapStateToProps = state => {
        const profile = state.scratchGui.auth ? state.scratchGui.auth.profile : null;
        const user = state.scratchGui.auth ? state.scratchGui.auth.user : null;
        return {
            projectChanged: state.scratchGui.projectChanged,
            // Do not emit target or project updates in fullscreen or player only mode
            // or when recording sounds (it leads to garbled recordings on low-power machines)
            shouldUpdateTargets: !state.scratchGui.mode.isFullScreen && !state.scratchGui.mode.isPlayerOnly &&
                !state.scratchGui.modals.soundRecorder,
            // Do not update the projectChanged state in fullscreen or player only mode
            shouldUpdateProjectChanged: !state.scratchGui.mode.isFullScreen && !state.scratchGui.mode.isPlayerOnly,
            vm: state.scratchGui.vm,
            username: state.session && state.session.session && state.session.session.user ?
                state.session.session.user.username : '',
            // Auth user info for saving visualizations (use user.id as fallback when profile not loaded yet)
            authUserId: profile?.id || user?.id || null,
            authUsername: profile?.username || user?.user_metadata?.username || null,
            // Anyone who isn't an admin or teacher counts as a student for
            // auto-save (covers null / legacy / odd-cased role values too).
            isStudent: profile ? (profile.role !== 'admin' && profile.role !== 'teacher') : !!user
        };
    };
    const mapDispatchToProps = dispatch => ({
        onTargetsUpdate: data => {
            dispatch(updateTargets(data.targetList, data.editingTarget));
        },
        onMonitorsUpdate: monitorList => {
            dispatch(updateMonitors(monitorList));
        },
        onBlockDragUpdate: areBlocksOverGui => {
            dispatch(updateBlockDrag(areBlocksOverGui));
        },
        onProjectRunStart: () => dispatch(setRunningState(true)),
        onProjectRunStop: () => dispatch(setRunningState(false)),
        onProjectChanged: () => dispatch(setProjectChanged()),
        onProjectSaved: () => dispatch(setProjectUnchanged()),
        onRuntimeStarted: () => dispatch(setStartedState(true)),
        onTurboModeOn: () => dispatch(setTurboState(true)),
        onTurboModeOff: () => dispatch(setTurboState(false)),
        onShowExtensionAlert: data => {
            dispatch(showExtensionAlert(data));
        },
        onMicListeningUpdate: listening => {
            dispatch(updateMicIndicator(listening));
        },
        onOpenVisualizationModal: () => {
            dispatch(openVisualizationModal());
        }
    });
    return connect(
        mapStateToProps,
        mapDispatchToProps
    )(VMListener);
};

export default vmListenerHOC;
