/**
 * Barcode API Service
 * NOTE: barcodeValue is NEVER exposed
 */

import api from './client';

export const barcodeApi = {
    /**
     * Scan barcode for billing lookup.
     */
    scan: async (barcodeValue) => {
        const response = await api.get(`/barcodes/scan/${barcodeValue}`);
        return response.data;
    },

    /**
     * Get barcode metadata by ID.
     */
    lookup: async (barcodeId) => {
        const response = await api.get(`/barcodes/lookup/${barcodeId}`);
        return response.data;
    },

    /**
     * Get barcode for a color.
     */
    getByColor: async (colorId) => {
        const response = await api.get(`/barcodes/by-color/${colorId}`);
        return response.data;
    },

    /**
     * Print barcode (increments print count).
     */
    print: async (barcodeId) => {
        const response = await api.post(`/barcodes/${barcodeId}/print`);
        return response.data;
    }
};

export default barcodeApi;
