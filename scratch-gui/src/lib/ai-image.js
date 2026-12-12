/**
 * AI image generation: talks to the quantum backend (/api/image/*), which calls OpenAI,
 * and turns its PNGs into costumes and backdrops.
 */
import {sanitizeSvg} from 'scratch-svg-renderer';
import {supabase} from './supabase-client';

const API_URL = process.env.QUANTUM_API_URL;

// Longest side of the reference costume sent with a sprite request
const REFERENCE_MAX_SIDE = 1024;

// Longest side, in stage units, of a vector costume: the same size as the built-in Zappy costumes
const SVG_LONGEST_SIDE = 120;
// A shape covering at least this share of the picture is a background, not part of the character
const BACKGROUND_SHARE = 0.9;
const SVG_NS = 'http://www.w3.org/2000/svg';
// Room around the shapes for their outlines, as a share of the longest side
const OUTLINE_MARGIN = 0.03;

/**
 * Error with a short code from the backend ("daily_limit", "blocked_prompt", ...)
 * that the dialog turns into a message for students.
 */
class AiImageError extends Error {
    constructor (code) {
        super(code);
        this.code = code;
    }
}

const authHeaders = async () => {
    const {data: {session}} = await supabase.auth.getSession();
    if (!session) throw new AiImageError('not_signed_in');
    return {Authorization: `Bearer ${session.access_token}`};
};

const callApi = async (path, options = {}) => {
    const headers = Object.assign({'Content-Type': 'application/json'}, await authHeaders());
    let response;
    try {
        response = await fetch(`${API_URL}${path}`, Object.assign({headers}, options));
    } catch (e) {
        throw new AiImageError('network');
    }
    const body = await response.json().catch(() => ({}));
    if (!response.ok) {
        if (response.status === 401) throw new AiImageError('not_signed_in');
        throw new AiImageError(typeof body.detail === 'string' ? body.detail : 'generation_failed');
    }
    return body;
};

/**
 * @returns {Promise<{remaining: number, limit: number}>} today's allowance for the signed-in user
 */
const fetchQuota = () => callApi('/api/image/quota');

/**
 * @param {object} request - {mode: 'sprite'|'backdrop', prompt, referencePng?, keepCenterEmpty?}
 * @returns {Promise<{images: Array<object>, remaining: number}>} generated images, ready for addGeneratedImage
 */
const generateImages = ({mode, prompt, referencePng, keepCenterEmpty}) => callApi('/api/image/generate', {
    method: 'POST',
    body: JSON.stringify({
        mode,
        prompt,
        reference_png: referencePng || null,
        keep_center_empty: keepCenterEmpty !== false
    })
});

/**
 * Draw a costume (bitmap or vector) onto a canvas and export it as a PNG data URL,
 * so it can be sent to the image model as the character reference.
 * @param {object} costume - a VM costume with an asset
 * @returns {Promise<string>} PNG data URL
 */
const costumeToPng = costume => new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
        const width = image.naturalWidth || image.width;
        const height = image.naturalHeight || image.height;
        // Vector costumes are small; scale them up so the model sees the details
        const scale = REFERENCE_MAX_SIDE / Math.max(width, height, 1);
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(width * scale));
        canvas.height = Math.max(1, Math.round(height * scale));
        canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/png'));
    };
    image.onerror = () => reject(new AiImageError('bad_reference'));
    image.src = costume.asset.encodeDataURI();
});

const base64ToBytes = base64 => {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
};

const base64ToText = base64 => new TextDecoder().decode(base64ToBytes(base64));

/**
 * Turn the model's SVG into a costume-sized one: drop a full-size background shape if the
 * model drew one, then crop to the character and scale it so its longest side is 120 stage units.
 * The SVG is measured in the page, so this must run in the browser.
 * @param {string} rawSvg - SVG text from the model
 * @returns {{svg: string, width: number, height: number}} fitted, sanitized SVG and its size
 */
const fitSvg = rawSvg => {
    const doc = new DOMParser().parseFromString(sanitizeSvg.sanitizeSvgText(rawSvg), 'image/svg+xml');
    const source = doc.documentElement;
    if (source.nodeName !== 'svg') throw new AiImageError('generation_failed');

    const host = document.createElement('div');
    host.style.cssText = 'position:absolute;left:-10000px;top:0;width:1024px;height:1024px;visibility:hidden';
    const svg = document.importNode(source, true);
    host.appendChild(svg);
    document.body.appendChild(host);
    try {
        const whole = svg.getBBox();
        const wholeArea = whole.width * whole.height;
        Array.from(svg.children).forEach(child => {
            if (!child.getBBox) return;
            const box = child.getBBox();
            if (wholeArea > 0 && box.width * box.height >= wholeArea * BACKGROUND_SHARE) {
                svg.removeChild(child);
            }
        });
        const shapes = svg.getBBox();
        if (!shapes.width || !shapes.height) throw new AiImageError('generation_failed');
        // getBBox leaves out stroke width, so add a margin to keep outlines from being cut off
        const margin = Math.max(shapes.width, shapes.height) * OUTLINE_MARGIN;
        const box = {
            x: shapes.x - margin,
            y: shapes.y - margin,
            width: shapes.width + (2 * margin),
            height: shapes.height + (2 * margin)
        };

        const scale = SVG_LONGEST_SIDE / Math.max(box.width, box.height);
        const width = Math.round(box.width * scale);
        const height = Math.round(box.height * scale);
        // Wrap the drawing so the costume's own coordinates start at 0,0 with the character filling it
        const group = doc.createElementNS(SVG_NS, 'g');
        group.setAttribute('transform', `scale(${scale}) translate(${-box.x} ${-box.y})`);
        Array.from(svg.childNodes).forEach(node => group.appendChild(node));
        svg.appendChild(group);
        svg.setAttribute('width', width);
        svg.setAttribute('height', height);
        svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
        svg.removeAttribute('preserveAspectRatio');
        return {svg: new XMLSerializer().serializeToString(svg), width, height};
    } finally {
        document.body.removeChild(host);
    }
};

/**
 * Get generated images ready to show and add: vector ones are fitted to costume size.
 * Pictures that can't be used are dropped.
 * @param {Array<object>} images - images from generateImages()
 * @returns {Array<object>} the images with a previewUrl, plus svg text for vector ones
 */
const prepareImages = images => images.map(image => {
    if (image.format !== 'svg') {
        return Object.assign({}, image, {previewUrl: `data:image/png;base64,${image.image_base64}`});
    }
    try {
        const fitted = fitSvg(base64ToText(image.image_base64));
        return Object.assign({}, image, {
            svg: fitted.svg,
            width: fitted.width,
            height: fitted.height,
            rotation_center_x: fitted.width / 2,
            rotation_center_y: fitted.height / 2,
            previewUrl: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(fitted.svg)}`
        });
    } catch (e) {
        return null;
    }
}).filter(Boolean);


/**
 * Add a generated image to the project as a costume of a sprite or as a backdrop.
 * Bitmaps are already sized for bitmapResolution 2 (sprites 240px longest side, backdrops 960x720);
 * vector ones were fitted by prepareImages.
 * @param {VirtualMachine} vm - the VM
 * @param {object} image - one item of prepareImages()
 * @param {string} name - costume or backdrop name
 * @param {?string} targetId - sprite to add the costume to; null adds a backdrop
 * @returns {Promise} resolves once the costume is added and selected
 */
const addGeneratedImage = (vm, image, name, targetId) => {
    const storage = vm.runtime.storage;
    const isVector = image.format === 'svg';
    const dataFormat = isVector ? storage.DataFormat.SVG : storage.DataFormat.PNG;
    const asset = storage.createAsset(
        isVector ? storage.AssetType.ImageVector : storage.AssetType.ImageBitmap,
        dataFormat,
        isVector ? new TextEncoder().encode(image.svg) : base64ToBytes(image.image_base64),
        null,
        true // generate md5
    );
    const costume = {
        name,
        dataFormat,
        asset,
        md5: `${asset.assetId}.${dataFormat}`,
        assetId: asset.assetId,
        bitmapResolution: isVector ? 1 : 2,
        rotationCenterX: image.rotation_center_x,
        rotationCenterY: image.rotation_center_y,
        skinId: null
    };
    return targetId ?
        vm.addCostume(costume.md5, costume, targetId) :
        vm.addBackdrop(costume.md5, costume);
};

export {
    AiImageError,
    addGeneratedImage,
    costumeToPng,
    fetchQuota,
    generateImages,
    prepareImages
};
