const VehicleSpecificationProvider = require('./VehicleSpecificationProvider');

const fetchClient = globalThis.fetch;

class NHTSASpecificationProvider extends VehicleSpecificationProvider {
    constructor() {
        super();
        this.sourceName = 'NHTSA_VPIC';
        this.baseUrl = 'https://vpic.nhtsa.dot.gov/api/vehicles';
    }

    async fetchDimensions({ make, model, year }) {
        try {
            // Encode parameters properly
            const uMake = encodeURIComponent(make);
            const uModel = encodeURIComponent(model);
            
            // Usamos el endpoint de especificaciones canadienses, que suele tener dimensiones
            const url = `${this.baseUrl}/GetCanadianVehicleSpecifications/?Year=${year}&Make=${uMake}&Model=${uModel}&format=json`;
            const response = await fetchClient(url);

            if (!response.ok) {
                return this._error(`HTTP ${response.status}`);
            }

            const data = await response.json();
            if (!data.Results || data.Results.length === 0) {
                return this._notFound();
            }

            // Podrían regresar varios "Results" (ej. diferentes configuraciones de un modelo)
            // Procesamos todas para encontrar las dimensiones
            const variants = data.Results.map(res => this._parseSpecs(res.Specs || []));

            // Filtrar los que no tengan al menos una dimensión válida
            const validVariants = variants.filter(v => v.l > 0 || v.w > 0 || v.h > 0 || v.kg > 0);

            if (validVariants.length === 0) {
                return this._notFound();
            }

            // Seleccionar la configuración "más grande" según lo pedido
            // Calculamos un score de tamaño (largo + ancho + alto) o (largo * ancho * alto) si están todos
            let bestVariant = validVariants[0];
            let maxScore = this._getSizeScore(bestVariant);

            for (let i = 1; i < validVariants.length; i++) {
                const score = this._getSizeScore(validVariants[i]);
                if (score > maxScore) {
                    maxScore = score;
                    bestVariant = validVariants[i];
                }
            }

            const { l, w, h, kg } = bestVariant;
            
            const isPartial = (!l || !w || !h || !kg);
            return {
                length_mm: l || null,
                width_mm: w || null,
                height_mm: h || null,
                curb_weight_kg: kg || null,
                status: isPartial ? 'PARTIAL' : 'VERIFIED',
                reason: validVariants.length > 1 ? `Found ${validVariants.length} variants, selected largest` : null,
                source: this.sourceName
            };

        } catch (error) {
            console.error('[NHTSA Provider] Error fetching dimensions:', error);
            return this._error(error.message);
        }
    }

    _getSizeScore(variant) {
        // Un heurístico simple: sumar las dimensiones disponibles
        return (variant.l || 0) + (variant.w || 0) + (variant.h || 0) + (variant.kg || 0);
    }

    _parseSpecs(specsArray) {
        let l = null;
        let w = null;
        let h = null;
        let kg = null;

        for (const spec of specsArray) {
            const name = (spec.Name || '').toUpperCase();
            const valueStr = (spec.Value || '').replace(/[^0-9.]/g, ''); // Extraer solo el número
            const value = parseFloat(valueStr);

            if (isNaN(value)) continue;

            // vPIC Canadian specs usan cm para OL/OW/OH y kg para CW
            if (name === 'OL') {
                // cm a mm
                l = value * 10;
            } else if (name === 'OW') {
                w = value * 10;
            } else if (name === 'OH') {
                h = value * 10;
            } else if (name === 'CW') {
                // Ya está en kg
                kg = value;
            }
        }

        return { l, w, h, kg };
    }

    _notFound() {
        return {
            length_mm: null, width_mm: null, height_mm: null, curb_weight_kg: null,
            status: 'NOT_FOUND', reason: 'No dimensions found in provider', source: this.sourceName
        };
    }

    _error(msg) {
        return {
            length_mm: null, width_mm: null, height_mm: null, curb_weight_kg: null,
            status: 'ERROR', reason: msg, source: this.sourceName
        };
    }
}

module.exports = new NHTSASpecificationProvider();
