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
                        assetId: '2dda10565e3d774fc01349264e4954a9',
                        name: 'wave',
                        bitmapResolution: 2,
                        md5ext: '2dda10565e3d774fc01349264e4954a9.png',
                        dataFormat: 'png',
                        rotationCenterX: 129,
                        rotationCenterY: 120
                    },
                    {
                        assetId: '6f6bf85564c4b0592e4b20b04964c89f',
                        name: 'think',
                        bitmapResolution: 2,
                        md5ext: '6f6bf85564c4b0592e4b20b04964c89f.png',
                        dataFormat: 'png',
                        rotationCenterX: 118,
                        rotationCenterY: 120
                    },
                    {
                        assetId: '402f6889a5a655e95b1b9800e629279b',
                        name: 'cheer',
                        bitmapResolution: 2,
                        md5ext: '402f6889a5a655e95b1b9800e629279b.png',
                        dataFormat: 'png',
                        rotationCenterX: 123,
                        rotationCenterY: 120
                    },
                    {
                        assetId: '608411c0b74f24454dc5051d580e5fda',
                        name: 'point',
                        bitmapResolution: 2,
                        md5ext: '608411c0b74f24454dc5051d580e5fda.png',
                        dataFormat: 'png',
                        rotationCenterX: 158,
                        rotationCenterY: 120
                    },
                    {
                        assetId: '18e931f1c5367a8a31147c301f555836',
                        name: 'read',
                        bitmapResolution: 2,
                        md5ext: '18e931f1c5367a8a31147c301f555836.png',
                        dataFormat: 'png',
                        rotationCenterX: 108,
                        rotationCenterY: 120
                    },
                    {
                        assetId: 'c9b4ed98cdd6922effedb4f77578e148',
                        name: 'sit',
                        bitmapResolution: 2,
                        md5ext: 'c9b4ed98cdd6922effedb4f77578e148.png',
                        dataFormat: 'png',
                        rotationCenterX: 127,
                        rotationCenterY: 120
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
