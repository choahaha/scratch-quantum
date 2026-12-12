import bindAll from 'lodash.bindall';
import classNames from 'classnames';
import PropTypes from 'prop-types';
import React from 'react';
import {injectIntl} from 'react-intl';

import Modal from '../../containers/modal.jsx';
import {fetchQuota, generateImages, prepareImages} from '../../lib/ai-image';
import styles from './ai-image-modal.css';

const MAX_PROMPT_LENGTH = 200;
// Costume and backdrop names are cut to this length
const MAX_NAME_LENGTH = 20;

const LABELS = {
    en: {
        title: {sprite: 'Make a costume with AI', backdrop: 'Draw a backdrop with AI'},
        intro: {
            sprite: 'Describe what this character is doing. AI draws a new costume in the same style.',
            backdrop: 'Describe the place. AI draws a new backdrop.'
        },
        placeholder: {sprite: 'e.g. running happily', backdrop: 'e.g. a snowy amusement park at night'},
        presets: {
            sprite: ['running', 'jumping', 'waving', 'sad', 'happy', 'sleeping'],
            backdrop: ['classroom', 'outer space', 'under the sea', 'forest', 'birthday party', 'snowy town']
        },
        current: 'Current costume',
        keepCenter: 'Leave room in the middle for a character',
        generate: 'Draw',
        again: 'Draw again',
        drawing: 'Drawing... this takes about 10 to 30 seconds.',
        pick: 'Pick the pictures you like (one or more), then add them.',
        add: n => (n > 1 ? `Add ${n} pictures` : 'Add'),
        remaining: n => `${n} left today`,
        errors: {
            daily_limit: 'You have used all of today\'s drawings. Try again tomorrow.',
            service_limit: 'AI drawing is taking a break for today. Try again tomorrow.',
            blocked_prompt: 'That can\'t be drawn. Try describing it differently.',
            moderation_blocked: 'That can\'t be drawn. Try describing it differently.',
            not_configured: 'AI drawing isn\'t set up yet. Please tell your teacher.',
            not_signed_in: 'Please sign in again to use AI drawing.',
            network: 'Couldn\'t reach the server. Check the internet connection.',
            generation_failed: 'The drawing didn\'t work. Please try again in a moment.'
        }
    },
    ko: {
        title: {sprite: 'AI로 모양 만들기', backdrop: 'AI로 배경 그리기'},
        intro: {
            sprite: '이 캐릭터가 무엇을 하는 모습인지 적어 보세요. AI가 같은 그림체로 새 모양을 그려 줘요.',
            backdrop: '어떤 장소인지 적어 보세요. AI가 새 배경을 그려 줘요.'
        },
        placeholder: {sprite: '예: 신나게 뛰는 모습', backdrop: '예: 눈 오는 밤의 놀이공원'},
        presets: {
            sprite: ['뛰는 모습', '점프하는 모습', '손 흔드는 모습', '슬퍼하는 모습', '기뻐하는 모습', '잠자는 모습'],
            backdrop: ['교실', '우주', '바닷속', '숲속', '생일 파티', '눈 오는 마을']
        },
        current: '지금 모양',
        keepCenter: '가운데에 캐릭터가 설 자리 비워 두기',
        generate: '그리기',
        again: '다시 그리기',
        drawing: '그리는 중이에요... 10~30초 정도 걸려요.',
        pick: '마음에 드는 그림을 골라 추가하세요. 여러 개 골라도 돼요.',
        add: n => (n > 1 ? `${n}개 추가하기` : '추가하기'),
        remaining: n => `오늘 ${n}번 남음`,
        errors: {
            daily_limit: '오늘 그릴 수 있는 횟수를 다 썼어요. 내일 다시 해 보세요.',
            service_limit: '오늘은 AI 그리기를 잠시 쉬어요. 내일 다시 해 보세요.',
            blocked_prompt: '이 내용으로는 그릴 수 없어요. 다른 표현으로 바꿔 보세요.',
            moderation_blocked: '이 내용으로는 그릴 수 없어요. 다른 표현으로 바꿔 보세요.',
            not_configured: 'AI 그리기가 아직 준비되지 않았어요. 선생님께 알려 주세요.',
            not_signed_in: 'AI 그리기를 쓰려면 다시 로그인해 주세요.',
            network: '서버에 연결하지 못했어요. 인터넷 연결을 확인해 주세요.',
            generation_failed: '그림을 만들지 못했어요. 잠시 후 다시 해 보세요.'
        }
    }
};

class AiImageModal extends React.Component {
    constructor (props) {
        super(props);
        bindAll(this, [
            'handleGenerate',
            'handlePromptChange',
            'handleKeepCenterChange',
            'handlePreset',
            'handlePick',
            'handleAdd',
            'handleKeyDown'
        ]);
        this.state = {
            prompt: '',
            keepCenterEmpty: true,
            loading: false,
            adding: false,
            images: [],
            // Indexes of the pictures the student picked
            selected: [],
            error: null,
            remaining: null
        };
    }
    componentDidMount () {
        this.mounted = true;
        fetchQuota()
            .then(({remaining}) => this.mounted && this.setState({remaining}))
            .catch(() => {}); // The count is only informational
    }
    componentWillUnmount () {
        this.mounted = false;
    }
    labels () {
        const locale = this.props.intl.locale || 'en';
        return LABELS[locale.startsWith('ko') ? 'ko' : 'en'];
    }
    handlePromptChange (e) {
        this.setState({prompt: e.target.value.slice(0, MAX_PROMPT_LENGTH)});
    }
    handleKeepCenterChange (e) {
        this.setState({keepCenterEmpty: e.target.checked});
    }
    handlePreset (e) {
        this.setState({prompt: e.currentTarget.dataset.preset});
    }
    handleKeyDown (e) {
        if (e.key === 'Enter') this.handleGenerate();
    }
    async handleGenerate () {
        const prompt = this.state.prompt.trim();
        if (!prompt || this.state.loading) return;
        this.setState({loading: true, error: null, images: [], selected: []});
        try {
            const referencePng = this.props.mode === 'sprite' ? await this.props.getReferencePng() : null;
            const result = await generateImages({
                mode: this.props.mode,
                prompt,
                referencePng,
                keepCenterEmpty: this.state.keepCenterEmpty
            });
            if (!this.mounted) return;
            const images = prepareImages(result.images);
            this.setState({
                loading: false,
                images,
                // A single picture is picked already, so it is one click to add
                selected: images.length === 1 ? [0] : [],
                remaining: result.remaining,
                error: images.length ? null : 'generation_failed'
            });
        } catch (e) {
            if (!this.mounted) return;
            this.setState({loading: false, error: e.code || 'generation_failed'});
        }
    }
    handlePick (e) {
        const index = Number(e.currentTarget.dataset.index);
        this.setState(({selected}) => ({
            selected: selected.includes(index) ?
                selected.filter(i => i !== index) :
                selected.concat(index).sort((a, b) => a - b)
        }));
    }
    async handleAdd () {
        const {adding, images, selected} = this.state;
        if (adding || !selected.length) return;
        const name = this.state.prompt.trim().slice(0, MAX_NAME_LENGTH);
        this.setState({adding: true});
        try {
            // One at a time, so the costumes keep the order shown; the editor numbers repeated names
            for (const index of selected) {
                await this.props.onAdd(images[index], name);
            }
            this.props.onRequestClose();
        } catch (e) {
            if (this.mounted) this.setState({adding: false, error: 'generation_failed'});
        }
    }
    render () {
        const {mode, referenceUrl, onRequestClose} = this.props;
        const {prompt, keepCenterEmpty, loading, adding, images, selected, error, remaining} = this.state;
        const labels = this.labels();

        return (
            <Modal
                className={styles.modalContent}
                contentLabel={labels.title[mode]}
                id="aiImageModal"
                onRequestClose={onRequestClose}
            >
                <div className={styles.body}>
                    <p className={styles.intro}>{labels.intro[mode]}</p>
                    <div className={styles.row}>
                        {mode === 'sprite' && referenceUrl ? (
                            <figure className={styles.reference}>
                                <img
                                    className={styles.checkerboard}
                                    src={referenceUrl}
                                />
                                <figcaption>{labels.current}</figcaption>
                            </figure>
                        ) : null}
                        <div className={styles.form}>
                            <div className={styles.inputRow}>
                                <input
                                    autoFocus
                                    className={styles.input}
                                    disabled={loading}
                                    maxLength={MAX_PROMPT_LENGTH}
                                    placeholder={labels.placeholder[mode]}
                                    type="text"
                                    value={prompt}
                                    onChange={this.handlePromptChange}
                                    onKeyDown={this.handleKeyDown}
                                />
                                <button
                                    className={styles.generateButton}
                                    disabled={loading || !prompt.trim()}
                                    onClick={this.handleGenerate}
                                >
                                    {images.length ? labels.again : labels.generate}
                                </button>
                            </div>
                            <div className={styles.presets}>
                                {labels.presets[mode].map(preset => (
                                    <button
                                        className={classNames(styles.preset, {
                                            [styles.presetActive]: preset === prompt
                                        })}
                                        data-preset={preset}
                                        disabled={loading}
                                        key={preset}
                                        onClick={this.handlePreset}
                                    >
                                        {preset}
                                    </button>
                                ))}
                            </div>
                            {mode === 'backdrop' ? (
                                <label className={styles.checkbox}>
                                    <input
                                        checked={keepCenterEmpty}
                                        disabled={loading}
                                        type="checkbox"
                                        onChange={this.handleKeepCenterChange}
                                    />
                                    {labels.keepCenter}
                                </label>
                            ) : null}
                            {remaining === null ? null : (
                                <div className={styles.remaining}>{labels.remaining(remaining)}</div>
                            )}
                        </div>
                    </div>

                    {loading ? (
                        <div className={styles.status}>
                            <div className={styles.spinner} />
                            {labels.drawing}
                        </div>
                    ) : null}
                    {error ? (
                        <div className={classNames(styles.status, styles.error)}>
                            {labels.errors[error] || labels.errors.generation_failed}
                        </div>
                    ) : null}
                    {images.length ? (
                        <React.Fragment>
                            <div className={styles.status}>{labels.pick}</div>
                            <div className={styles.results}>
                                {images.map((image, i) => (
                                    <button
                                        aria-pressed={selected.includes(i)}
                                        className={classNames(styles.result, styles[mode], {
                                            [styles.selected]: selected.includes(i)
                                        })}
                                        data-index={i}
                                        disabled={adding}
                                        key={i}
                                        onClick={this.handlePick}
                                    >
                                        <img
                                            className={mode === 'sprite' ? styles.checkerboard : null}
                                            src={image.previewUrl}
                                        />
                                        {selected.includes(i) ? <span className={styles.check}>{'✓'}</span> : null}
                                    </button>
                                ))}
                            </div>
                            <div className={styles.addRow}>
                                <button
                                    className={styles.generateButton}
                                    disabled={adding || !selected.length}
                                    onClick={this.handleAdd}
                                >
                                    {labels.add(selected.length)}
                                </button>
                            </div>
                        </React.Fragment>
                    ) : null}
                </div>
            </Modal>
        );
    }
}

AiImageModal.propTypes = {
    // Resolves to a PNG data URL of the character to redraw (sprite mode)
    getReferencePng: PropTypes.func,
    intl: PropTypes.shape({locale: PropTypes.string}).isRequired,
    mode: PropTypes.oneOf(['sprite', 'backdrop']).isRequired,
    // Adds the chosen image to the project; may return a promise
    onAdd: PropTypes.func.isRequired,
    onRequestClose: PropTypes.func.isRequired,
    // Preview of the costume being redrawn (sprite mode)
    referenceUrl: PropTypes.string
};

export {LABELS};
export default injectIntl(AiImageModal);
