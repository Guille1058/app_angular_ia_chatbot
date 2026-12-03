import { ApiError } from '@google/genai';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { test, type TestContext } from 'node:test';
import { createApp } from './app.ts';
import { withFallback, type StoryGenerator } from './gemini.ts';
import {
  parseStoryResponse,
  validateChatRequest,
  validateStoryRequest,
  type StoryResponse,
} from './story.ts';

const validRequest = {
  name: 'Luna',
  age: 6,
  theme: 'Un bosque mágico',
  moral: 'Pedir ayuda es una fortaleza',
  length: 'corta',
};

const story: StoryResponse = {
  type: 'story',
  title: 'Luna y las luciérnagas',
  paragraphs: ['Luna volvió a casa.'],
  moral: 'Pedir ayuda es una fortaleza',
};

async function post(
  t: TestContext,
  generator: StoryGenerator,
  body: string,
  path = '/api/stories',
) {
  const server = createApp(generator).listen(0, 'localhost');
  t.after(() => server.close());
  await once(server, 'listening');
  const { port } = server.address() as AddressInfo;
  return fetch(`http://localhost:${port}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body,
  });
}

test('devuelve el cuento y solo envía al generador los campos conocidos', async (t) => {
  const generator = t.mock.fn<StoryGenerator>(async () => story);
  const response = await post(t, generator, JSON.stringify({ ...validRequest, extra: 'x' }));

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), story);
  assert.deepEqual(generator.mock.calls[0]?.arguments, [validRequest]);
});

const invalidFields = {
  name: '   ',
  age: 13,
  theme: 'a'.repeat(201),
  moral: 42,
  length: 'enorme',
};

for (const [field, value] of Object.entries(invalidFields)) {
  test(`responde 400 sin llamar al generador si "${field}" no es válido`, async (t) => {
    const generator = t.mock.fn<StoryGenerator>(async () => story);
    const response = await post(t, generator, JSON.stringify({ ...validRequest, [field]: value }));
    const body = (await response.json()) as { fields: Record<string, string> };

    assert.equal(response.status, 400);
    assert.deepEqual(Object.keys(body.fields), [field]);
    assert.equal(generator.mock.callCount(), 0);
  });
}

for (const [providerStatus, status, text] of [
  [429, 503, /Espera un minuto/],
  [503, 503, /Espera un minuto/],
  [400, 500, /no está bien configurado/],
] as const) {
  test(`explica el fallo ${providerStatus} de Gemini sin exponer sus detalles`, async (t) => {
    t.mock.method(console, 'error', () => {});
    const generator: StoryGenerator = async () => {
      throw new ApiError({ message: 'detalle interno', status: providerStatus });
    };
    const response = await post(t, generator, JSON.stringify(validRequest));
    const body = await response.text();

    assert.equal(response.status, status);
    assert.match(body, text);
    assert.doesNotMatch(body, /detalle interno/);
  });
}

const chatRequest = { story, age: 6, message: 'Hazlo más corto' };

test('el chat envía al generador el cuento actual, la edad y la petición', async (t) => {
  const generator = t.mock.fn<StoryGenerator>(async () => story);
  const response = await post(t, generator, JSON.stringify(chatRequest), '/api/stories/chat');

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), story);
  assert.deepEqual(generator.mock.calls[0]?.arguments, [chatRequest]);
});

const invalidChatFields = {
  story: { ...story, paragraphs: [] },
  age: '6',
  message: 'a'.repeat(301),
};

for (const [field, value] of Object.entries(invalidChatFields)) {
  test(`el chat responde 400 sin llamar al generador si "${field}" no es válido`, async (t) => {
    const generator = t.mock.fn<StoryGenerator>(async () => story);
    const body = JSON.stringify({ ...chatRequest, [field]: value });
    const response = await post(t, generator, body, '/api/stories/chat');
    const { fields } = (await response.json()) as { fields: Record<string, string> };

    assert.equal(response.status, 400);
    assert.deepEqual(Object.keys(fields), [field]);
    assert.equal(generator.mock.callCount(), 0);
  });
}

for (const text of ['12345 !!!', '\u200b', 'ana@example.com', 'Llama al 612 345 678']) {
  test(`no acepta el texto ${JSON.stringify(text)}`, () => {
    assert.equal(validateStoryRequest({ ...validRequest, name: text }).ok, false);
    assert.equal(validateChatRequest({ ...chatRequest, message: text }).ok, false);
  });
}

test('no muestra detalles internos si la petición está mal codificada', async (t) => {
  const server = createApp(async () => story).listen(0, 'localhost');
  t.after(() => server.close());
  await once(server, 'listening');
  const { port } = server.address() as AddressInfo;
  const response = await fetch(`http://localhost:${port}/api/stories`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=foo' },
    body: '{}',
  });

  assert.equal(response.status, 415);
  assert.deepEqual(Object.keys((await response.json()) as object), ['error']);
});

test('responde 400 si el cuerpo no es JSON', async (t) => {
  const response = await post(t, async () => story, '{mal');
  assert.equal(response.status, 400);
});

test('responde 502 sin exponer el error del proveedor', async (t) => {
  t.mock.method(console, 'error', () => {});
  const generator: StoryGenerator = async () => {
    throw new Error('detalle interno');
  };
  const response = await post(t, generator, JSON.stringify(validRequest));

  assert.equal(response.status, 502);
  assert.doesNotMatch(await response.text(), /detalle interno/);
});

test('usa el siguiente modelo si uno falla, y solo falla si fallan todos', async (t) => {
  t.mock.method(console, 'warn', () => {});
  const request = { ...validRequest, length: 'corta' } as const;
  const busy: StoryGenerator = async () => {
    throw new Error('saturado');
  };
  const unused = t.mock.fn<StoryGenerator>(async () => story);

  assert.deepEqual(await withFallback([busy, async () => story, unused])(request), story);
  assert.equal(unused.mock.callCount(), 0);
  await assert.rejects(withFallback([busy, busy])(request), /saturado/);
});

test('acepta las respuestas story y redirect, y rechaza las demás', () => {
  const redirect = { type: 'redirect', message: '¿Qué te gustaría ajustar?' };
  assert.deepEqual(parseStoryResponse(JSON.stringify(story)), story);
  assert.deepEqual(parseStoryResponse(JSON.stringify(redirect)), redirect);
  assert.throws(() => parseStoryResponse(JSON.stringify({ ...story, paragraphs: [] })));
  assert.throws(() => parseStoryResponse('no es JSON'));
});
