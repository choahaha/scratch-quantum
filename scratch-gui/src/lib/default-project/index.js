import projectData from './project-data';

/* eslint-disable import/no-unresolved */
import popWav from '!arraybuffer-loader!./83a9787d4cb6f3b7632b4ddfebf74367.wav?';
import meowWav from '!arraybuffer-loader!./83c36d806dc92327b9e7049a565c6bff.wav?';
import backdrop from '!raw-loader!./cd21514d0531fdffb22204e0ec5ed84a.svg?';
import qubit0 from '!raw-loader!../../../static/quantum-assets/08c5e5b789abdcfb92fcfa81bec40eae.svg?';
import qubit1 from '!raw-loader!../../../static/quantum-assets/d72d70325e375edec56319fd6d779628.svg?';
import qubit2 from '!raw-loader!../../../static/quantum-assets/a667db1a3d5e3a7ecfd1f26918420581.svg?';
import qubit3 from '!raw-loader!../../../static/quantum-assets/85e8be4a677f367cf612d9588dd3d0b1.svg?';
import qubit4 from '!raw-loader!../../../static/quantum-assets/92bfa1cbbf56c56ff63dd061e1970158.svg?';
import qubit5 from '!raw-loader!../../../static/quantum-assets/5c6b867564a3470820a629294af4e267.svg?';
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
        id: '08c5e5b789abdcfb92fcfa81bec40eae',
        assetType: 'ImageVector',
        dataFormat: 'SVG',
        data: encoder.encode(qubit0)
    }, {
        id: 'd72d70325e375edec56319fd6d779628',
        assetType: 'ImageVector',
        dataFormat: 'SVG',
        data: encoder.encode(qubit1)
    }, {
        id: 'a667db1a3d5e3a7ecfd1f26918420581',
        assetType: 'ImageVector',
        dataFormat: 'SVG',
        data: encoder.encode(qubit2)
    }, {
        id: '85e8be4a677f367cf612d9588dd3d0b1',
        assetType: 'ImageVector',
        dataFormat: 'SVG',
        data: encoder.encode(qubit3)
    }, {
        id: '92bfa1cbbf56c56ff63dd061e1970158',
        assetType: 'ImageVector',
        dataFormat: 'SVG',
        data: encoder.encode(qubit4)
    }, {
        id: '5c6b867564a3470820a629294af4e267',
        assetType: 'ImageVector',
        dataFormat: 'SVG',
        data: encoder.encode(qubit5)
    }];
};

export default defaultProject;
