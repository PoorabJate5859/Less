/**
 * Barcode Configuration
 * Settings for barcode generation.
 * 
 * IMMUTABLE RULE: Barcode exists ONLY at COLOR level.
 * One Color = One Barcode (1:1)
 */

module.exports = {
    // Default barcode format
    defaultFormat: 'CODE128',

    // Supported formats
    supportedFormats: ['CODE128', 'EAN13', 'EAN8', 'UPC', 'CODE39'],

    // Barcode value generation settings
    generation: {
        // Prefix for internal barcode values
        prefix: 'BC',

        // Total length of barcode value (excluding prefix)
        length: 10,

        // Include timestamp in generation for uniqueness
        includeTimestamp: true
    },

    // Print settings
    print: {
        // Default label size (in mm)
        labelWidth: 50,
        labelHeight: 30,

        // Include item name on label
        showItemName: true,

        // Include color name on label
        showColorName: true,

        // Include price on label
        showPrice: true
    }
};
