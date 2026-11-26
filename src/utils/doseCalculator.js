const formatoDosis = /^(\d+(?:[.,]\d+)?)(?:\s*[-–]\s*(\d+(?:[.,]\d+)?))?\s*(cc|ml|g|kg|l)\s*(?:(?:\/|por\s+|en\s+)\s*)?(200\s*l|estañ[oó]n|litros?|l)$/i;
const formatoNumero = /^\d+(?:[.,]\d+)?$/;
const unidades = /^(cc|ml|g|kg|l)$/i;

const numero = (valor) => Number(String(valor).replace(',', '.'));
const mostrar = (valor) => String(Number(valor.toPrecision(12)));

export function calcularDosisDual(dosisStr) {
  const original = typeof dosisStr === 'string' ? dosisStr.trim() : '';
  const pendiente = { dosisLitro: '—', dosisEstanon: '—', textoCompleto: original || '—' };
  const datos = original.match(formatoDosis);
  if (!datos) return pendiente;

  const [, inferior, superior, unidadOriginal, base] = datos;
  const valores = superior === undefined ? [numero(inferior)] : [numero(inferior), numero(superior)];
  if (valores.some((valor) => !Number.isFinite(valor) || valor <= 0) || valores[0] > valores[1]) {
    return pendiente;
  }

  const unidad = unidadOriginal.toLowerCase() === 'ml' ? 'cc' : unidadOriginal.toLowerCase();
  const porEstanon = /^(200|estañ)/i.test(base);
  const escalaLitro = porEstanon && (unidad === 'kg' || unidad === 'l') ? 1000 : 1;
  const unidadLitro = escalaLitro === 1 ? unidad : (unidad === 'kg' ? 'g' : 'cc');
  const litros = valores.map((valor) => porEstanon ? valor / 200 * escalaLitro : valor);
  const estanones = valores.map((valor) => porEstanon ? valor : valor * 200);
  if ([...litros, ...estanones].some((valor) => !Number.isFinite(valor) || valor <= 0)) return pendiente;
  const dosisLitro = `${litros.map(mostrar).join(' - ')} ${unidadLitro}/L`;
  const dosisEstanon = `${estanones.map(mostrar).join(' - ')} ${unidad} / 200 L`;
  return { dosisLitro, dosisEstanon, textoCompleto: `${dosisLitro} (${dosisEstanon})` };
}

function convertir(valor, unidad, factor, base) {
  const entrada = String(valor ?? '').trim();
  if (!formatoNumero.test(entrada) || !unidades.test(unidad)) return '';
  const resultado = numero(entrada) * factor;
  if (!Number.isFinite(resultado) || resultado <= 0) return '';
  return `${mostrar(resultado)} ${unidad}${base}`;
}

export function calcularDosisParaTanque(dosis, volumen) {
  const { dosisLitro } = calcularDosisDual(dosis);
  const datos = dosisLitro.match(/^(\d+(?:\.\d+)?) (cc|g|kg|l)\/L$/);
  const cantidad = datos && Number(datos[1]) * Number(volumen);
  if (!Number.isFinite(cantidad) || cantidad <= 0) return null;
  return { cantidad: mostrar(cantidad), unidad: datos[2] };
}

export function obtenerDosisDeLinea(linea) {
  const original = linea.dosis?.trim() || linea.dosisLitro?.trim() || linea.dosisEstanon?.trim() || '';
  const dual = calcularDosisDual(original);
  return {
    ...dual,
    notaDosis: dual.dosisLitro === '—' ? (original || 'Dosis pendiente de verificar') : ''
  };
}

export function convertirLitroAEstanon(valorLitro, unidad = 'cc') {
  return convertir(valorLitro, unidad, 200, ' / 200 L');
}

export function convertirEstanonALitro(valorEstanon, unidad = 'cc') {
  return convertir(valorEstanon, unidad, 1 / 200, '/L');
}
