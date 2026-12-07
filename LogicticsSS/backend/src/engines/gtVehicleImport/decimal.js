/**
 * Aritmética decimal exacta basada en BigInt (escala interna de 8 decimales).
 * Evita errores de precisión IEEE-754 en cálculos monetarios y tributarios.
 * Implementa redondeo HALF_UP (estándar fiscal/SAT Guatemala) a 2 decimales.
 */

const INTERNAL_SCALE = 8;
const SCALE_FACTOR = 10n ** BigInt(INTERNAL_SCALE);

/**
 * Convierte número o cadena decimal a entero escalado BigInt (escala 10^8).
 * @param {number|string|bigint} value
 * @returns {bigint}
 */
function toScaled(value) {
  if (typeof value === 'bigint') return value;
  if (value === null || value === undefined || value === '') {
    throw new TypeError('Valor decimal nulo o vacío');
  }
  const str = typeof value === 'number'
    ? (Number.isFinite(value) ? value.toFixed(INTERNAL_SCALE) : (() => { throw new TypeError(`Número inválido: ${value}`); })())
    : String(value).trim().replace(/,/g, '');

  const match = /^([+-])?(\d+)(?:\.(\d+))?$/.exec(str);
  if (!match) {
    throw new TypeError(`Formato decimal inválido: "${value}"`);
  }

  const sign = match[1] === '-' ? -1n : 1n;
  const intPart = BigInt(match[2]);
  const fracRaw = match[3] || '';

  // Si tiene más dígitos que INTERNAL_SCALE, redondeamos HALF_UP al último dígito interno
  let fracScaled;
  if (fracRaw.length <= INTERNAL_SCALE) {
    fracScaled = BigInt(fracRaw.padEnd(INTERNAL_SCALE, '0'));
  } else {
    const truncated = BigInt(fracRaw.slice(0, INTERNAL_SCALE));
    const nextDigit = Number(fracRaw[INTERNAL_SCALE]);
    fracScaled = nextDigit >= 5 ? truncated + 1n : truncated;
  }

  return sign * (intPart * SCALE_FACTOR + fracScaled);
}

/**
 * Redondea un BigInt escalado (10^8) a `decimals` posiciones usando HALF_UP.
 * @param {bigint} scaled
 * @param {number} decimals
 * @returns {bigint} BigInt re-escalado a 10^8 con los dígitos inferiores en 0
 */
function roundScaled(scaled, decimals = 2) {
  if (decimals < 0 || decimals > INTERNAL_SCALE) {
    throw new RangeError(`Decimales fuera de rango (0..${INTERNAL_SCALE}): ${decimals}`);
  }
  const diff = INTERNAL_SCALE - decimals;
  if (diff === 0) return scaled;

  const factor = 10n ** BigInt(diff);
  const half = factor / 2n;
  const isNeg = scaled < 0n;
  const abs = isNeg ? -scaled : scaled;

  const quotient = abs / factor;
  const remainder = abs % factor;
  const rounded = remainder >= half ? quotient + 1n : quotient;
  const res = rounded * factor;
  return isNeg ? -res : res;
}

/**
 * Convierte un BigInt escalado a cadena decimal con `decimals` decimales exactos.
 * @param {bigint} scaled
 * @param {number} decimals
 * @returns {string}
 */
function formatScaled(scaled, decimals = 2) {
  const rounded = roundScaled(scaled, decimals);
  const isNeg = rounded < 0n;
  const abs = isNeg ? -rounded : rounded;
  const intPart = abs / SCALE_FACTOR;
  const fracPart = abs % SCALE_FACTOR;

  if (decimals === 0) {
    return `${isNeg ? '-' : ''}${intPart.toString()}`;
  }

  const fracStr = fracPart.toString().padStart(INTERNAL_SCALE, '0').slice(0, decimals);
  return `${isNeg ? '-' : ''}${intPart.toString()}.${fracStr}`;
}

/**
 * Convierte un valor a número redondeado a `decimals` decimales exactos.
 * @param {number|string|bigint} value
 * @param {number} decimals
 * @returns {number}
 */
function roundHalfUp(value, decimals = 2) {
  return Number(formatScaled(toScaled(value), decimals));
}

function add(a, b) {
  return toScaled(a) + toScaled(b);
}

function sub(a, b) {
  return toScaled(a) - toScaled(b);
}

function mul(a, b) {
  const sa = toScaled(a);
  const sb = toScaled(b);
  const prod = sa * sb;
  // Dividir por SCALE_FACTOR con redondeo HALF_UP
  const isNeg = prod < 0n;
  const abs = isNeg ? -prod : prod;
  const half = SCALE_FACTOR / 2n;
  const q = abs / SCALE_FACTOR;
  const r = abs % SCALE_FACTOR;
  const res = r >= half ? q + 1n : q;
  return isNeg ? -res : res;
}

function div(a, b) {
  const sa = toScaled(a);
  const sb = toScaled(b);
  if (sb === 0n) {
    throw new RangeError('División por cero en aritmética decimal');
  }
  const num = sa * SCALE_FACTOR;
  const isNeg = (num < 0n) !== (sb < 0n);
  const absNum = num < 0n ? -num : num;
  const absDen = sb < 0n ? -sb : sb;
  const q = absNum / absDen;
  const r = absNum % absDen;
  const res = (r * 2n) >= absDen ? q + 1n : q;
  return isNeg ? -res : res;
}

/**
 * Calcula `base * (ratePercent / 100)` y redondea HALF_UP a `decimals`.
 * @param {number|string|bigint} base
 * @param {number|string|bigint} ratePercent
 * @param {number} decimals
 * @returns {number}
 */
function applyPercent(base, ratePercent, decimals = 2) {
  const rateFraction = div(toScaled(ratePercent), toScaled(100));
  const raw = mul(toScaled(base), rateFraction);
  return Number(formatScaled(raw, decimals));
}

function sumMoney(values, decimals = 2) {
  let acc = 0n;
  for (const v of values) {
    if (v === null || v === undefined) continue;
    acc += roundScaled(toScaled(v), decimals);
  }
  return Number(formatScaled(acc, decimals));
}

function mulMoney(a, b, decimals = 2) {
  return Number(formatScaled(mul(a, b), decimals));
}

function divMoney(a, b, decimals = 2) {
  return Number(formatScaled(div(a, b), decimals));
}

function addMoney(a, b, decimals = 2) {
  return Number(formatScaled(add(a, b), decimals));
}

function toFixedMoney(value, decimals = 2) {
  return formatScaled(toScaled(value), decimals);
}

module.exports = {
  INTERNAL_SCALE,
  toScaled,
  roundScaled,
  formatScaled,
  roundHalfUp,
  add,
  sub,
  mul,
  div,
  applyPercent,
  sumMoney,
  mulMoney,
  divMoney,
  addMoney,
  toFixedMoney
};
