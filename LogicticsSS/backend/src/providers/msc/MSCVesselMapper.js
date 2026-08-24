/**
 * Mapea la respuesta de la API de MSC (Vessels) al formato interno
 * requerido por la tabla SSL_CAT_VESSELS.
 */
class MSCVesselMapper {
  static toInternalModel(mscVessel, carrierId = 5) {
    // MSC retorna campos como vesselName, vesselImoNumber, vesselCallSign
    return {
      imo: mscVessel.vesselImoNumber || null,
      mmsi: null, // Si MSC no lo envía, se deja null
      vessel_name: mscVessel.vesselName || 'UNKNOWN',
      carrier_id: carrierId,
      flag: mscVessel.vesselFlag || null,
      year_built: mscVessel.yearBuilt || null,
      length: null,
      beam: null,
      draft: null,
      gross_tonnage: null,
      vehicle_capacity: null,
      container_capacity: null,
      active: true,
      source_type: 'API_MSC',
      external_code: mscVessel.vesselCallSign || null
    };
  }

  static toInternalList(mscVesselsList, carrierId = 5) {
    if (!Array.isArray(mscVesselsList)) {
      return [];
    }
    return mscVesselsList.map(v => this.toInternalModel(v, carrierId));
  }
}

module.exports = MSCVesselMapper;
