import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calcularDosisDual, calcularDosisParaTanque, obtenerDosisDeLinea } from '../src/utils/doseCalculator.js';
import { storageService } from '../src/services/storageService.js';
import { photoStorageService } from '../src/services/photoStorageService.js';

const CLAVES = {
  clientes: 'agroasesor_clientes_db_v2',
  visitas: 'agroasesor_visitas_db_v2',
  reportes: 'agroasesor_reportes_expediente_v2',
  formulas: 'agroasesor_formulas_predefinidas_v2'
};

function conAlmacenamiento(datos, bloquear = () => false) {
  const estado = new Map(Object.entries(datos).map(([clave, valor]) => [clave, JSON.stringify(valor)]));
  globalThis.localStorage = {
    getItem: clave => estado.get(clave) ?? null,
    setItem(clave, valor) {
      if (bloquear(clave, valor)) throw new Error('Cuota de prueba');
      estado.set(clave, String(valor));
    },
    removeItem: clave => estado.delete(clave)
  };
  return estado;
}

test('convierte coma decimal, rangos y masa por estañón', () => {
  assert.equal(calcularDosisDual('1,5 ml/L').dosisEstanon, '300 cc / 200 L');
  assert.equal(calcularDosisDual('1,5 – 2,5 ml/L').dosisLitro, '1.5 - 2.5 cc/L');
  assert.deepEqual(calcularDosisParaTanque('1 kg / 200 L', 1000), { cantidad: '5000', unidad: 'g' });
});

test('conserva la dosis por superficie e ignora conversiones antiguas incorrectas', () => {
  const dosis = obtenerDosisDeLinea({ dosis: '2 kg/ha', dosisEstanon: '400 kg / 200 L' });
  assert.equal(dosis.notaDosis, '2 kg/ha');
  assert.equal(dosis.dosisEstanon, '—');
  assert.equal(calcularDosisParaTanque('2 kg/ha', 200), null);
  assert.equal(calcularDosisParaTanque('1-2 ml/L', 200), null);
  assert.equal(calcularDosisDual('200 cc').dosisEstanon, '—');
});

test('conserva las visitas previas si falla el guardado por cuota', () => {
  const visitas = [{ id: 'visita-anterior' }];
  const estado = conAlmacenamiento({ [CLAVES.visitas]: visitas }, clave => clave === CLAVES.visitas);
  assert.throws(() => storageService.guardarVisitaActiva({ id: 'visita-nueva' }), /Cuota/);
  assert.deepEqual(JSON.parse(estado.get(CLAVES.visitas)), visitas);
});

test('conserva todos los informes y avisa de un fallo de guardado', (prueba) => {
  prueba.mock.method(console, 'error', () => {});
  const reportes = Array.from({ length: 60 }, (_, indice) => ({ id: 'informe-' + indice }));
  const estado = conAlmacenamiento({ [CLAVES.clientes]: [], [CLAVES.reportes]: reportes },
    (clave, valor) => clave === CLAVES.reportes && valor.includes('no-cabe'));
  assert.equal(storageService.guardarReporteEnExpediente('cliente-1', { id: 'nuevo' }).id, 'nuevo');
  assert.equal(JSON.parse(estado.get(CLAVES.reportes)).length, 61);
  assert.equal(storageService.guardarReporteEnExpediente('cliente-1', { id: 'no-cabe' }), null);
  assert.equal(JSON.parse(estado.get(CLAVES.reportes)).length, 61);
});

test('restaura informes, fórmulas y fotos junto con los expedientes', async (prueba) => {
  const estado = conAlmacenamiento({});
  const fotos = [{ id: 'foto-1', dataUrl: 'data:image/jpeg;base64,YQ==' }];
  const importar = prueba.mock.method(photoStorageService, 'importarFotos', async () => {});
  const datos = { clientes: [{ id: 'cliente-1' }], visitas: [{ id: 'visita-1' }],
    reportesExpediente: [{ id: 'informe-1' }], formulasPredefinidas: [{ id: 'formula-1' }], fotos };
  assert.deepEqual(await storageService.importarRespaldoJSON(JSON.stringify(datos)), { exito: true });
  assert.deepEqual(importar.mock.calls[0].arguments, [fotos]);
  assert.deepEqual(JSON.parse(estado.get(CLAVES.reportes)), datos.reportesExpediente);
  assert.deepEqual(JSON.parse(estado.get(CLAVES.formulas)), datos.formulasPredefinidas);
});

test('revierte los expedientes si falla la importación de fotos', async (prueba) => {
  const clientesPrevios = [{ id: 'anterior' }];
  const estado = conAlmacenamiento({ [CLAVES.clientes]: clientesPrevios });
  prueba.mock.method(photoStorageService, 'importarFotos', async () => { throw new Error('Sin espacio'); });
  const datos = { clientes: [{ id: 'nuevo' }], visitas: [],
    fotos: [{ id: 'foto-1', dataUrl: 'data:image/jpeg;base64,YQ==' }] };
  assert.equal((await storageService.importarRespaldoJSON(JSON.stringify(datos))).exito, false);
  assert.deepEqual(JSON.parse(estado.get(CLAVES.clientes)), clientesPrevios);
  assert.equal(estado.has(CLAVES.visitas), false);
});
