import assert from 'node:assert/strict';
import { test } from 'node:test';
import { obtenerReferenciaNutricional, resolverCultivoNutricion } from '../src/data/cropNutrition.js';
import { geminiService } from '../src/services/geminiService.js';

test('identifica cebolla legada y chile dulce por nombre o identificador', () => {
  assert.equal(resolverCultivoNutricion({ cultivoId: 'hortalizas', variedad: 'Cebolla' }), 'cebolla');
  assert.equal(obtenerReferenciaNutricional({ cultivoNombre: 'Capsicum annuum L.' }).nombre, 'Chile dulce');
  assert.equal(obtenerReferenciaNutricional({ cultivoId: 'fresa' }), null);
  assert.equal(obtenerReferenciaNutricional({ cultivoId: 'hortalizas', variedad: 'Lechuga' }), null);
});

test('el asistente sin conexión devuelve la guía de cada cultivo y su fuente', (prueba) => {
  prueba.mock.method(geminiService, 'getApiKey', () => '');
  return Promise.all(['cebolla', 'chile_dulce'].map(async cultivoId => {
    const contexto = { cultivoId, etapaFenologica: 'Establecimiento' };
    const resultado = await geminiService.consultarAsistente({ modulo: 'fertirriego', contexto });
    assert.match(resultado.sugerencias, /Etapa registrada: Establecimiento/);
    assert.ok(resultado.sugerencias.includes(obtenerReferenciaNutricional(contexto).url));
  }));
});

test('la consulta incluye la referencia del cultivo activo y la etapa indicada', async (prueba) => {
  prueba.mock.method(geminiService, 'getApiKey', () => 'clave-de-prueba');
  prueba.mock.method(geminiService, 'getModel', () => geminiService.getModelosDisponibles()[0]);
  const enviar = prueba.mock.method(globalThis, 'fetch', async () => Response.json({
    candidates: [{ content: { parts: [{ text: 'Respuesta de prueba' }] } }]
  }));
  const res = await geminiService.consultarAsistente({
    modulo: 'fertirriego', contexto: { cultivoId: 'cebolla', etapaFenologica: 'Bulbificación' },
    promptUsuario: '¿Qué debo medir?'
  });
  assert.equal(res.texto, 'Respuesta de prueba');
  assert.equal(enviar.mock.callCount(), 1);
  const [url, opciones] = enviar.mock.calls[0].arguments;
  const mensaje = JSON.parse(opciones.body).contents[0].parts[0].text;
  assert.match(url, /gemini-3\.8-flash/);
  assert.match(mensaje, /Bulbificación/);
  assert.match(mensaje, /Cebolla_Edit\.pdf/);
  assert.doesNotMatch(mensaje, /F01-9829/);
});
