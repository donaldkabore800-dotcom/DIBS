const assert = require('node:assert/strict');
const { after, before, test } = require('node:test');
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-only-secret-that-is-at-least-32-bytes';

const app = require('../src/app');

let server;
let baseUrl;

before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
});

test('applique les en-têtes de sécurité et masque Express', async () => {
  const response = await fetch(`${baseUrl}/`);

  assert.equal(response.status, 200);
  assert.equal(response.headers.get('x-powered-by'), null);
  assert.ok(response.headers.has('content-security-policy'));
});

test('refuse les origines CORS non autorisées', async () => {
  const response = await fetch(`${baseUrl}/`, {
    headers: { Origin: 'https://origine-inconnue.example' },
  });

  assert.equal(response.headers.get('access-control-allow-origin'), null);
});

test('protège les routes administrateur', async () => {
  const response = await fetch(`${baseUrl}/api/admin/demandes`);

  assert.equal(response.status, 401);
});

test('protège les nouvelles actions de gestion du catalogue et de l’historique', async () => {
  const paths = [
    '/api/admin/historique',
    '/api/admin/catalogue/services',
    '/api/admin/catalogue/tarifs',
    '/api/admin/catalogue/categories',
    '/api/admin/catalogue/realisations',
  ];

  for (const path of paths) {
    const response = await fetch(`${baseUrl}${path}`);
    assert.equal(response.status, 401, path);
  }
});

test('valide les données du catalogue avant toute écriture', async () => {
  const token = jwt.sign({ id: 1, role: 'admin' }, process.env.JWT_SECRET, {
    algorithm: 'HS256',
  });
  const response = await fetch(`${baseUrl}/api/admin/catalogue/services`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ nom: '   ' }),
  });

  assert.equal(response.status, 400);
});

test('rejette un message de contact mal formé avant accès à la base', async () => {
  const response = await fetch(`${baseUrl}/api/messages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      nom_expediteur: 'Visiteur',
      email: 'adresse-invalide',
      sujet: 'Question',
      contenu: 'Bonjour',
    }),
  });

  assert.equal(response.status, 400);
});

test('rejette une inscription incomplète avant accès à la base', async () => {
  const response = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ nom: 'Visiteur' }),
  });

  assert.equal(response.status, 400);
});

test('signale explicitement quand la connexion Google n’est pas configurée', async () => {
  const originalClientId = process.env.GOOGLE_CLIENT_ID;
  delete process.env.GOOGLE_CLIENT_ID;

  try {
    const response = await fetch(`${baseUrl}/api/auth/google`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id_token: 'a-valid-looking-google-id-token' }),
    });

    assert.equal(response.status, 503);
    assert.match((await response.json()).message, /Google n’est pas configurée/);
  } finally {
    if (originalClientId === undefined) delete process.env.GOOGLE_CLIENT_ID;
    else process.env.GOOGLE_CLIENT_ID = originalClientId;
  }
});

test('renvoie une erreur JSON pour les routes inconnues', async () => {
  const response = await fetch(`${baseUrl}/api/route-inconnue`);

  assert.equal(response.status, 404);
  assert.deepEqual(await response.json(), { message: 'Route introuvable' });
});

test('limite la taille des corps JSON', async () => {
  const response = await fetch(`${baseUrl}/api/messages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ contenu: 'a'.repeat(101 * 1024) }),
  });

  assert.equal(response.status, 413);
});

test('limite les tentatives de connexion invalides', async () => {
  const responses = [];
  for (let attempt = 0; attempt < 12; attempt += 1) {
    const response = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'adresse-invalide', mot_de_passe: 'incorrect' }),
    });
    responses.push(response.status);
  }

  assert.ok(responses.includes(429));
  assert.equal(responses[responses.length - 1], 429);
});
