class VehicleSpecificationProvider {
    /**
     * @param {Object} params
     * @param {string} params.make - Marca del vehículo
     * @param {string} params.model - Modelo del vehículo
     * @param {number} params.year - Año del vehículo
     * @returns {Promise<{
     *   length_mm: number|null,
     *   width_mm: number|null,
     *   height_mm: number|null,
     *   curb_weight_kg: number|null,
     *   status: string, // 'VERIFIED', 'PARTIAL', 'NOT_FOUND', 'ERROR'
     *   reason: string|null,
     *   source: string
     * }>}
     */
    async fetchDimensions({ make, model, year }) {
        throw new Error('fetchDimensions must be implemented by subclass');
    }
}

module.exports = VehicleSpecificationProvider;
