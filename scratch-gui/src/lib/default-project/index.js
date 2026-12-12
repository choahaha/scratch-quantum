import projectData from './project-data';

/* eslint-disable import/no-unresolved */
import popWav from '!arraybuffer-loader!./83a9787d4cb6f3b7632b4ddfebf74367.wav?';
import meowWav from '!arraybuffer-loader!./83c36d806dc92327b9e7049a565c6bff.wav?';
import backdrop from '!raw-loader!./cd21514d0531fdffb22204e0ec5ed84a.svg?';
import qubit0 from '!arraybuffer-loader!../../../static/quantum-assets/2dda10565e3d774fc01349264e4954a9.png?';
import qubit1 from '!arraybuffer-loader!../../../static/quantum-assets/6f6bf85564c4b0592e4b20b04964c89f.png?';
import qubit2 from '!arraybuffer-loader!../../../static/quantum-assets/402f6889a5a655e95b1b9800e629279b.png?';
import qubit3 from '!arraybuffer-loader!../../../static/quantum-assets/608411c0b74f24454dc5051d580e5fda.png?';
import qubit4 from '!arraybuffer-loader!../../../static/quantum-assets/18e931f1c5367a8a31147c301f555836.png?';
import qubit5 from '!arraybuffer-loader!../../../static/quantum-assets/c9b4ed98cdd6922effedb4f77578e148.png?';
/* eslint-enable import/no-unresolved */

const defaultProject = translator => {
    let _TextEncoder;
    if (typeof TextEncoder === 'undefined') {
        _TextEncoder = require('fastestsmallesttextencoderdecoder').TextEncoder;
    } else {
        _TextEncoder = TextEncoder;
    }
    const encoder = new _TextEncoder();

    const projectJson = projectData(translator);
    return [{
        id: 0,
        assetType: 'Project',
        dataFormat: 'JSON',
        data: JSON.stringify(projectJson)
    }, {
        id: '83a9787d4cb6f3b7632b4ddfebf74367',
        assetType: 'Sound',
        dataFormat: 'WAV',
        data: new Uint8Array(popWav)
    }, {
        id: '83c36d806dc92327b9e7049a565c6bff',
        assetType: 'Sound',
        dataFormat: 'WAV',
        data: new Uint8Array(meowWav)
    }, {
        id: 'cd21514d0531fdffb22204e0ec5ed84a',
        assetType: 'ImageVector',
        dataFormat: 'SVG',
        data: encoder.encode(backdrop)
    }, {
        id: '2dda10565e3d774fc01349264e4954a9',
        assetType: 'ImageBitmap',
        dataFormat: 'PNG',
        data: new Uint8Array(qubit0)
    }, {
        id: '6f6bf85564c4b0592e4b20b04964c89f',
        assetType: 'ImageBitmap',
        dataFormat: 'PNG',
        data: new Uint8Array(qubit1)
    }, {
        id: '402f6889a5a655e95b1b9800e629279b',
        assetType: 'ImageBitmap',
        dataFormat: 'PNG',
        data: new Uint8Array(qubit2)
    }, {
        id: '608411c0b74f24454dc5051d580e5fda',
        assetType: 'ImageBitmap',
        dataFormat: 'PNG',
        data: new Uint8Array(qubit3)
    }, {
        id: '18e931f1c5367a8a31147c301f555836',
        assetType: 'ImageBitmap',
        dataFormat: 'PNG',
        data: new Uint8Array(qubit4)
    }, {
        id: 'c9b4ed98cdd6922effedb4f77578e148',
        assetType: 'ImageBitmap',
        dataFormat: 'PNG',
        data: new Uint8Array(qubit5)
    }];
};

export default defaultProject;
