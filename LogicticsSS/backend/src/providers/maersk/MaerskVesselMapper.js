class MaerskVesselMapper {
  static toInternalModel(maerskVessel, carrierId = 6) { // Assuming Maersk is 6, or whatever we assign
    return {
      imo: maerskVessel.vesselIMONumber || maerskVessel.imo || null,
      mmsi: maerskVessel.mmsi || null,
      vessel_name: maerskVessel.vesselName || maerskVessel.name || 'UNKNOWN',
      carrier_id: carrierId,
      flag: maerskVessel.vesselFlag || null,
      year_built: maerskVessel.yearBuilt || null,
      length: maerskVessel.length || null,
      beam: maerskVessel.beam || null,
      draft: maerskVessel.draft || null,
      gross_tonnage: maerskVessel.grossTonnage || null,
      vehicle_capacity: null,
      container_capacity: null,
      active: true,
      source_type: 'API_MAERSK',
      external_code: maerskVessel.vesselCallSign || maerskVessel.callSign || null
    };
  }

  static toInternalList(maerskVesselsList, carrierId = 6) {
    if (!Array.isArray(maerskVesselsList)) {
      return [];
    }
    return maerskVesselsList.map(v => this.toInternalModel(v, carrierId));
  }
}

module.exports = MaerskVesselMapper;
