// Referencias de extensión para interpretar el lote y preparar una consulta.
const referencias = {
  cebolla: {
    nombre: 'Cebolla',
    objetivos: ['Establecimiento y enraizamiento', 'Crecimiento de follaje', 'Formación y llenado de bulbo', 'Maduración de bulbo'],
    fuente: 'INTA · Guía técnica de producción de cebolla, pp. 24–26',
    url: 'https://platicar.go.cr/images/buscador/documents/pdf/2021/Cebolla_Edit.pdf#page=24',
    alcance: 'Cebolla de bulbo en suelo. Ajusta el programa al análisis, cultivar, zona, historial y rendimiento esperado.',
    etapas: [
      { nombre: 'Establecimiento', criterio: 'Revisa el fósforo disponible y los aportes residuales antes de decidir la fertilización de base.' },
      { nombre: 'Crecimiento vegetativo', criterio: 'Fracciona el nitrógeno según el desarrollo y el aporte del suelo. Durante esta etapa se forman raíces y follaje.' },
      { nombre: 'Bulbificación y maduración', criterio: 'Ajusta el suministro al inicio observado de bulbificación, que depende del cultivar y la zona. Revisa el aporte de potasio y evita prolongar el estímulo vegetativo con nitrógeno tardío.' }
    ],
    referencia: 'La guía cita 90–180 kg de K₂O/ha para producción según el suelo. Es una referencia por superficie para ajustar con el análisis, no una cantidad de producto ni una dosis por tanque.',
    datos: 'Etapa y días desde siembra o trasplante, cultivar, área, análisis de suelo con método y unidades, aportes previos, volumen de riego y rendimiento esperado.'
  },
  chile_dulce: {
    nombre: 'Chile dulce',
    objetivos: ['Establecimiento y enraizamiento', 'Floración y cuajado', 'Llenado de fruto', 'Balance nutricional durante cosecha'],
    fuente: 'INTA · Manual de recomendaciones en chile dulce (2023), pp. 15 y 25–27',
    url: 'https://www.mag.go.cr/bibliotecavirtual/F01-9829.pdf',
    alcance: 'Distingue campo abierto, ambiente protegido en suelo y cultivo en sustrato. Ajusta el programa al sistema y a la calidad del agua.',
    etapas: [
      { nombre: 'Trasplante y establecimiento', criterio: 'Prioriza la nutrición por la raíz. Define el aporte inicial según el análisis del suelo o sustrato y el desarrollo de la planta.' },
      { nombre: 'Floración y cuajado', criterio: 'Revisa vigor y aportes de nitrógeno, potasio y calcio. Verifica la uniformidad de humedad y considera el balance completo antes de ajustar un nutriente.' },
      { nombre: 'Llenado y cosecha', criterio: 'Ajusta según la carga de frutos. Si hay necrosis apical, revisa primero la regularidad del riego, la salinidad y el aporte de calcio.' }
    ],
    referencia: 'El cuadro 8 ilustra una solución final de 1.000 L con CE de referencia de 2 mS/cm en el ejemplo. Mide CE y pH en el gotero. El valor depende del agua y del sistema y no corresponde a un tanque madre.',
    datos: 'Etapa, carga de frutos, sistema y sustrato, análisis de suelo y agua, pH, CE y alcalinidad del agua, volumen de riego, fertilizantes disponibles y relación de inyección si aplica.'
  }
};

function normalizar(valor) {
  return (typeof valor === 'string' ? valor : '').trim().toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replaceAll('_', ' ');
}

export function resolverCultivoNutricion({ cultivoId, cultivoNombre, variedad } = {}) {
  const id = normalizar(cultivoId);
  const nombre = normalizar(cultivoNombre);
  if (id === 'cebolla' || /\b(?:cebolla|allium cepa)\b/.test(nombre) ||
      ((!id || id === 'hortalizas') && normalizar(variedad) === 'cebolla')) return 'cebolla';
  if (id === 'chile dulce' || /\b(?:chile dulce|pimiento|capsicum annuum)\b/.test(nombre)) return 'chile_dulce';
  return cultivoId || (nombre.startsWith('fresa') ? 'fresa' : '');
}

export function obtenerReferenciaNutricional(lote) {
  const id = resolverCultivoNutricion(lote);
  return Object.hasOwn(referencias, id) ? referencias[id] : null;
}

export function resumirReferenciaNutricional(referencia) {
  if (!referencia) return '';
  return [
    referencia.alcance,
    ...referencia.etapas.map(({ nombre, criterio }) => `• ${nombre}: ${criterio}`),
    referencia.referencia,
    `Datos para ajustar el plan: ${referencia.datos}`,
    `Fuente: ${referencia.fuente} — ${referencia.url}`
  ].join('\n');
}
