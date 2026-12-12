/**
 * Library assets bundled with Scratch Quantum instead of hosted on the Scratch CDN.
 * Files live in static/quantum-assets/ and are named by the MD5 of their content,
 * like every other Scratch asset, so projects that use them save and load normally.
 */
const LOCAL_ASSETS = [
    // Qubit, Qubit 0 and Qubit 1 as vector costumes (traced from the PNGs below), so the
    // paint bucket recolours whole shapes: wave, think, cheer, point, read, sit, q0, q1
    '08c5e5b789abdcfb92fcfa81bec40eae.svg',
    'd72d70325e375edec56319fd6d779628.svg',
    'a667db1a3d5e3a7ecfd1f26918420581.svg',
    '85e8be4a677f367cf612d9588dd3d0b1.svg',
    '92bfa1cbbf56c56ff63dd061e1970158.svg',
    '5c6b867564a3470820a629294af4e267.svg',
    '38686ee32092d65f1a2614ee0d0f29ea.svg',
    '87b82582a1237c01b99dbdbb9c98746b.svg',
    // Earlier bitmap versions of the same costumes, kept for projects that use them
    // Qubit sprite (wave, think, cheer, point, read, sit)
    '2dda10565e3d774fc01349264e4954a9.png',
    '6f6bf85564c4b0592e4b20b04964c89f.png',
    '402f6889a5a655e95b1b9800e629279b.png',
    '608411c0b74f24454dc5051d580e5fda.png',
    '18e931f1c5367a8a31147c301f555836.png',
    'c9b4ed98cdd6922effedb4f77578e148.png',
    // Qubit 0 and Qubit 1 sprites (q0, q1)
    'b464d3e46e645287c1f565c31f2aa9f0.png',
    'd18ed647a321b6bf15175b9a3abac574.png',
    // The sprites below were replaced in the library by the ones above (2026-12-12).
    // Their files stay so projects that already use them keep loading.
    // Qubit1 sprite (Qubit1_1 ... Qubit1_6)
    'd3e828697fd4339cf404d8ff755925a0.png',
    'fc88e38b3f1ee02d7b65f34b5176b154.png',
    '1379658c9b4bd4de381ed893ae75816f.png',
    'e532dcf3ed7d0e54821f0c47e1186312.png',
    '39fc6371830f1827eef4467f757f66ae.png',
    '6ee0c10bc04751aeecddf36651e05118.png',
    // Qubit2 sprite (Qubit2_1 ... Qubit2_6)
    '1762054f702db15ff8477f3d179c3931.png',
    '602b016b308ec4bae06e07676645633d.png',
    '061a2aa74e53905729db72d3a44b2117.png',
    '016f2f598d057cd207ae1ad35d8d18c3.png',
    '95604f6cdc3ef77ec04602bacd674520.png',
    '0b47ed82ec8886e0e7e979b4b9222ef8.png',
    // State sprite (ground, excited)
    'acd0d83688d1ded7f476d818e017fec7.png',
    '906eddf479c3d9b7aef6bde8e3d8c90a.png',
    // Alice, Bob and Qcat sprites
    '1ea2e425e61e3c2f29295732dbe95aa2.png',
    '184615c73af0fda92ef60be8dbf708d6.png',
    '3d8897917685ad0b21ed25f634f55793.png',
    // Zappy sprite (ground, excited)
    '5868e4cdf2d96fd268aae4a733745a9a.png',
    'ab1ac9bf37edfd867f7d0c9cc522064a.png',
    // Zappy 2 sprite, pink (ground, excited)
    '5ed9ca0f0530b62b5a19731669202fd9.png',
    '5e37da14ecf78ca674dc9d12e7aefa38.png',
    // Arctic backdrop of the default project (a copy of the Scratch library one)
    '67e0db3305b3c8bac3a363b1c428892e.png',
    // Birthday 1 (quiet living room) and Birthday 2 (party) backdrops
    '6bfcb4576ed480f3ae37b540bf19cbad.png',
    '264960f080dc659bca508113bad7584e.png'
];

/**
 * @param {string} md5ext - asset file name, e.g. "d3e8...a0.png"
 * @returns {?string} relative URL of the bundled file, or null if the asset is not bundled
 */
const getLocalAssetURL = md5ext => (
    LOCAL_ASSETS.includes(md5ext) ? `static/quantum-assets/${md5ext}` : null
);

export default getLocalAssetURL;
