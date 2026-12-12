import {defineMessages} from 'react-intl';
import sharedMessages from '../shared-messages';

let messages = defineMessages({
    meow: {
        defaultMessage: 'Meow',
        description: 'Name for the meow sound',
        id: 'gui.defaultProject.meow'
    },
    variable: {
        defaultMessage: 'my variable',
        description: 'Name for the default variable',
        id: 'gui.defaultProject.variable'
    }
});

messages = {...messages, ...sharedMessages};

// use the default message if a translation function is not passed
const defaultTranslator = msgObj => msgObj.defaultMessage;

/**
 * Generate a localized version of the default project
 * @param {function} translateFunction a function to use for translating the default names
 * @return {object} the project data json for the default project
 */
const projectData = translateFunction => {
    const translator = translateFunction || defaultTranslator;
    return ({
        targets: [
            {
                isStage: true,
                name: 'Stage',
                variables: {
                    '`jEk@4|i[#Fk?(8x)AV.-my variable': [
                        translator(messages.variable),
                        0
                    ]
                },
                lists: {},
                broadcasts: {},
                blocks: {},
                currentCostume: 0,
                costumes: [
                    {
                        assetId: 'cd21514d0531fdffb22204e0ec5ed84a',
                        name: translator(messages.backdrop, {index: 1}),
                        md5ext: 'cd21514d0531fdffb22204e0ec5ed84a.svg',
                        dataFormat: 'svg',
                        rotationCenterX: 240,
                        rotationCenterY: 180
                    },
                    {
                        assetId: '67e0db3305b3c8bac3a363b1c428892e',
                        name: 'Arctic',
                        bitmapResolution: 2,
                        md5ext: '67e0db3305b3c8bac3a363b1c428892e.png',
                        dataFormat: 'png',
                        rotationCenterX: 480,
                        rotationCenterY: 360
                    }
                ],
                sounds: [
                    {
                        assetId: '83a9787d4cb6f3b7632b4ddfebf74367',
                        name: translator(messages.pop),
                        dataFormat: 'wav',
                        format: '',
                        rate: 11025,
                        sampleCount: 258,
                        md5ext: '83a9787d4cb6f3b7632b4ddfebf74367.wav'
                    }
                ],
                volume: 100
            },
            {
                isStage: false,
                name: 'Qubit',
                variables: {},
                lists: {},
                broadcasts: {},
                blocks: {},
                currentCostume: 0,
                costumes: [
                    {
                        assetId: '08c5e5b789abdcfb92fcfa81bec40eae',
                        name: 'wave',
                        md5ext: '08c5e5b789abdcfb92fcfa81bec40eae.svg',
                        dataFormat: 'svg',
                        rotationCenterX: 64.38,
                        rotationCenterY: 60.0
                    },
                    {
                        assetId: 'd72d70325e375edec56319fd6d779628',
                        name: 'think',
                        md5ext: 'd72d70325e375edec56319fd6d779628.svg',
                        dataFormat: 'svg',
                        rotationCenterX: 59.01,
                        rotationCenterY: 60.0
                    },
                    {
                        assetId: 'a667db1a3d5e3a7ecfd1f26918420581',
                        name: 'cheer',
                        md5ext: 'a667db1a3d5e3a7ecfd1f26918420581.svg',
                        dataFormat: 'svg',
                        rotationCenterX: 61.58,
                        rotationCenterY: 60.0
                    },
                    {
                        assetId: '85e8be4a677f367cf612d9588dd3d0b1',
                        name: 'point',
                        md5ext: '85e8be4a677f367cf612d9588dd3d0b1.svg',
                        dataFormat: 'svg',
                        rotationCenterX: 79.19,
                        rotationCenterY: 60.0
                    },
                    {
                        assetId: '92bfa1cbbf56c56ff63dd061e1970158',
                        name: 'read',
                        md5ext: '92bfa1cbbf56c56ff63dd061e1970158.svg',
                        dataFormat: 'svg',
                        rotationCenterX: 54.22,
                        rotationCenterY: 60.0
                    },
                    {
                        assetId: '5c6b867564a3470820a629294af4e267',
                        name: 'sit',
                        md5ext: '5c6b867564a3470820a629294af4e267.svg',
                        dataFormat: 'svg',
                        rotationCenterX: 63.58,
                        rotationCenterY: 60.0
                    }
                ],
                sounds: [
                    {
                        assetId: '83c36d806dc92327b9e7049a565c6bff',
                        name: translator(messages.meow),
                        dataFormat: 'wav',
                        format: '',
                        rate: 22050,
                        sampleCount: 18688,
                        md5ext: '83c36d806dc92327b9e7049a565c6bff.wav'
                    }
                ],
                volume: 100,
                visible: true,
                x: 0,
                y: 0,
                size: 100,
                direction: 90,
                draggable: false,
                rotationStyle: 'all around'
            }
        ],
        meta: {
            semver: '3.0.0',
            vm: '0.1.0',
            agent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_13_3) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/65.0.3325.181 Safari/537.36' // eslint-disable-line max-len
        }
    });
};


export default projectData;
