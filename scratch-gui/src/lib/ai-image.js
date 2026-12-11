/**
 * AI image generation: talks to the quantum backend (/api/image/*), which calls OpenAI,
 * and turns its PNGs into costumes and backdrops.
 */
import {supabase} from './supabase-client';

const API_URL = process.env.QUANTUM_API_URL;

// Longest side of the reference costume sent with a sprite request
const REFERENCE_MAX_SIDE = 1024;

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

/**
 * Add a generated image to the project as a costume of a sprite or as a backdrop.
 * The backend already sized it for bitmapResolution 2 (sprites 240px longest side, backdrops 960x720).
 * @param {VirtualMachine} vm - the VM
 * @param {object} image - one item of generateImages().images
 * @param {string} name - costume or backdrop name
 * @param {?string} targetId - sprite to add the costume to; null adds a backdrop
 * @returns {Promise} resolves once the costume is added and selected
 */
const addGeneratedImage = (vm, image, name, targetId) => {
    const storage = vm.runtime.storage;
    const asset = storage.createAsset(
        storage.AssetType.ImageBitmap,
        storage.DataFormat.PNG,
        base64ToBytes(image.image_base64),
        null,
        true // generate md5
    );
    const costume = {
        name,
        dataFormat: 'png',
        asset,
        md5: `${asset.assetId}.png`,
        assetId: asset.assetId,
        bitmapResolution: 2,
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
    generateImages
};
