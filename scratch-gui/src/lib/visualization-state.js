/**
 * Global state for visualization modal
 * Stores imageData, histogram, type and onClose callback that can't be stored in Redux
 * (histogram is {counts, sequence} for a histogram drawn in the browser instead of an image)
 */

let visualizationData = {
    imageData: null,
    histogram: null,
    type: null,
    onClose: null
};

export const setVisualizationData = (imageData, type, onClose, histogram = null) => {
    visualizationData = {imageData, histogram, type, onClose};
};

export const getVisualizationData = () => visualizationData;

export const clearVisualizationData = () => {
    visualizationData = {
        imageData: null,
        histogram: null,
        type: null,
        onClose: null
    };
};
