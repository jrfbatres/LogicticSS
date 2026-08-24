/**
 * @typedef {Object} DcsaSetup
 * @property {string} [eventType] - Event type, max 10 chars.
 * @property {string} [eventClassifier] - Event classifier: ACT, EST, PLN. (3 chars)
 * @property {string} [eventTypeCode] - Event type code. (4 chars)
 * @property {string} [facilityType] - Facility type, max 9 chars.
 * @property {string} [emptyIndicator] - Indicator if empty: EMPTY, LADEN. (5 chars)
 * @property {string} [transportMode] - Mode of transport: VESSEL, RAIL, TRACK, BARGE. (max 6 chars)
 * @property {string} [documentType] - Document type. (3 chars)
 */

/**
 * @typedef {Object} Status
 * @property {string} [code] - Status code.
 * @property {string} [description] - Status description.
 */

/**
 * @typedef {Object} EdiMapping
 * @property {Status} [equipmentStatus] - Equipment status.
 * @property {Status} [shipmentStatus] - Shipment status.
 */

/**
 * @typedef {Object} EquipmentActivityCode
 * @property {string} [description] - Description of the activity code.
 * @property {string} [glossary] - Glossary or detailed explanation.
 * @property {DcsaSetup} [dcsaSetup] - DCSA setup mapping.
 * @property {EdiMapping[]} [ediMappings] - List of EDI mappings.
 */

/**
 * @typedef {Object} VesselFlag
 * @property {string} [code] - Flag code (e.g., PT).
 * @property {string} [name] - Flag country name.
 */

/**
 * @typedef {Object} Vessel
 * @property {string} [vesselName] - Vessel name.
 * @property {number} [vesselImoNumber] - Vessel IMO number.
 * @property {string} [vesselCallSign] - Vessel call sign.
 * @property {VesselFlag} [vesselFlag] - Vessel flag information.
 * @property {number} [vesselBuiltYear] - Vessel built year.
 */

/**
 * @typedef {Object} UNLocationCode
 * @property {string} [UNLocationCode] - 5-character UN Location Code.
 * @property {string} [name] - Location name.
 * @property {string} [country] - Country name.
 * @property {string} [countrySubdivision] - Country subdivision or state.
 * @property {number} [latitude] - Latitude.
 * @property {number} [longitude] - Longitude.
 * @property {string} [timezone] - Timezone string.
 * @property {string} [timezoneOffset] - UTC Timezone offset (e.g. UTC+02:00).
 */

/**
 * @typedef {Object} HarmonizedSystemCode
 * @property {string} [harmonizedSystemCode] - Harmonized system code (e.g., NC9618).
 * @property {string} [description] - Description of the commodity.
 */

/**
 * @typedef {Object} ValidationError
 * @property {string} [property] - The property that failed validation.
 * @property {string} [Value] - The value provided.
 * @property {string} [message] - Error message.
 */

/**
 * @typedef {Object} ValidationErrorResponse
 * @property {string} [httpMethod] - HTTP Method.
 * @property {string} [requestUri] - Request URI.
 * @property {number} [statusCode] - Status Code.
 * @property {string} [statusCodeText] - Status Code Text.
 * @property {string} [errorDateTime] - Datetime of error.
 * @property {ValidationError[]} [errors] - List of validation errors.
 */

module.exports = {};
