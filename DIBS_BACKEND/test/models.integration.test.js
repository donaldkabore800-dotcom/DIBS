const assert = require('node:assert/strict');
const { after, before, test } = require('node:test');
const jwt = require('jsonwebtoken');
const { OAuth2Client } = require('google-auth-library');

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-only-secret-that-is-at-least-32-bytes';

const app = require('../src/app');
const pool = require('../src/config/db');
const adminModel = require('../src/models/admin.model');
const transactionModel = require('../src/models/transaction.model');

let server;
let baseUrl;
const adminToken = jwt.sign({ id: 1, role: 'admin' }, process.env.JWT_SECRET, {
  algorithm: 'HS256',
});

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

test('inclut le contenu nécessaire dans les listes admin des demandes et messages', async () => {
  const originalQuery = pool.query;
  const queries = [];
  pool.query = async (sql, params) => {
    queries.push({ sql, params });
    return [[], []];
  };

  try {
    await adminModel.listDemandes();
    await adminModel.listMessages();

    assert.match(queries[0].sql, /d\.description/);
    assert.match(queries[1].sql, /telephone.*sujet.*contenu/);
  } finally {
    pool.query = originalQuery;
  }
});

test('relie la route admin au modèle catalogue avec pagination', async () => {
  const originalQuery = pool.query;
  const queries = [];
  pool.query = async (sql, params) => {
    queries.push({ sql, params });
    return [[{ id_service: 4, nom: 'Service test', actif: 1 }], []];
  };

  try {
    const response = await fetch(`${baseUrl}/api/admin/catalogue/services?page=2&limit=8`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.page, 2);
    assert.equal(body.limit, 8);
    assert.equal(body.items[0].id_service, 4);
    assert.deepEqual(queries[0].params, [8, 8]);
  } finally {
    pool.query = originalQuery;
  }
});

test('crée un service et son audit dans la même transaction', async () => {
  const originalGetConnection = pool.getConnection;
  const calls = [];
  const connection = {
    async beginTransaction() {
      calls.push('begin');
    },
    async query(sql, params) {
      calls.push({ sql, params });
      if (sql.startsWith('INSERT INTO service')) return [{ insertId: 12 }, []];
      if (sql.includes('INSERT INTO historique_modification')) return [{ insertId: 1 }, []];
      throw new Error(`Requête non prévue dans le test: ${sql}`);
    },
    async commit() {
      calls.push('commit');
    },
    async rollback() {
      calls.push('rollback');
    },
    release() {
      calls.push('release');
    },
  };
  pool.getConnection = async () => connection;

  try {
    const response = await fetch(`${baseUrl}/api/admin/catalogue/services`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${adminToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ nom: 'Service test' }),
    });
    const body = await response.json();

    assert.equal(response.status, 201);
    assert.equal(body.id_service, 12);
    assert.deepEqual(calls.map((call) => (typeof call === 'string' ? call : 'query')), [
      'begin',
      'query',
      'query',
      'commit',
      'release',
    ]);
  } finally {
    pool.getConnection = originalGetConnection;
  }
});

test('annule une transaction qui échoue et libère la connexion', async () => {
  const originalGetConnection = pool.getConnection;
  const calls = [];
  pool.getConnection = async () => ({
    async beginTransaction() {
      calls.push('begin');
    },
    async commit() {
      calls.push('commit');
    },
    async rollback() {
      calls.push('rollback');
    },
    release() {
      calls.push('release');
    },
  });

  try {
    await assert.rejects(
      transactionModel.withTransaction(async () => {
        throw new Error('transaction test failure');
      }),
      /transaction test failure/
    );
    assert.deepEqual(calls, ['begin', 'rollback', 'release']);
  } finally {
    pool.getConnection = originalGetConnection;
  }
});

test('vérifie Google côté serveur et renvoie la session client locale', async () => {
  const originalClientId = process.env.GOOGLE_CLIENT_ID;
  const originalVerify = OAuth2Client.prototype.verifyIdToken;
  const originalQuery = pool.query;
  process.env.GOOGLE_CLIENT_ID = 'test-google-client-id';
  OAuth2Client.prototype.verifyIdToken = async ({ idToken, audience }) => {
    assert.equal(idToken, 'test-google-id-token');
    assert.equal(audience, 'test-google-client-id');
    return {
      getPayload: () => ({
        sub: 'google-sub-123',
        email: 'client@example.com',
        email_verified: true,
        given_name: 'Marie',
        family_name: 'Test',
      }),
    };
  };
  pool.query = async (sql, params) => {
    assert.match(sql, /WHERE google_sub = \?/);
    assert.deepEqual(params, ['google-sub-123']);
    return [[{
      id_client: 42,
      nom: 'Test',
      prenom: 'Marie',
      email: 'client@example.com',
      actif: 1,
    }], []];
  };

  try {
    const response = await fetch(`${baseUrl}/api/auth/google`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id_token: 'test-google-id-token' }),
    });
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.user.id, 42);
    assert.equal(body.user.role, 'client');
    assert.equal(jwt.verify(body.token, process.env.JWT_SECRET).id, 42);
  } finally {
    OAuth2Client.prototype.verifyIdToken = originalVerify;
    pool.query = originalQuery;
    if (originalClientId === undefined) delete process.env.GOOGLE_CLIENT_ID;
    else process.env.GOOGLE_CLIENT_ID = originalClientId;
  }
});

test('crée un compte client pour une nouvelle identité Google vérifiée', async () => {
  const originalClientId = process.env.GOOGLE_CLIENT_ID;
  const originalVerify = OAuth2Client.prototype.verifyIdToken;
  const originalQuery = pool.query;
  const inserts = [];
  process.env.GOOGLE_CLIENT_ID = 'test-google-client-id';
  OAuth2Client.prototype.verifyIdToken = async () => ({
    getPayload: () => ({
      sub: 'google-sub-new',
      email: 'new.client@example.com',
      email_verified: true,
      given_name: 'Nouveau',
      family_name: 'Client',
    }),
  });
  pool.query = async (sql, params) => {
    if (sql.includes('WHERE google_sub = ?')) return [[], []];
    if (sql.includes('WHERE email = ?')) return [[], []];
    if (sql.includes('INSERT INTO client')) {
      inserts.push({ sql, params });
      return [{ insertId: 73 }, []];
    }
    throw new Error(`Requête non prévue dans le test Google: ${sql}`);
  };

  try {
    const response = await fetch(`${baseUrl}/api/auth/google`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id_token: 'test-google-id-token' }),
    });
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.user.id, 73);
    assert.equal(body.user.email, 'new.client@example.com');
    assert.equal(inserts.length, 1);
    assert.match(inserts[0].sql, /google_sub/);
    assert.equal(inserts[0].params[2], 'new.client@example.com');
    assert.match(inserts[0].params[3], /^\$2[aby]\$/);
    assert.equal(inserts[0].params[4], 'google-sub-new');
  } finally {
    OAuth2Client.prototype.verifyIdToken = originalVerify;
    pool.query = originalQuery;
    if (originalClientId === undefined) delete process.env.GOOGLE_CLIENT_ID;
    else process.env.GOOGLE_CLIENT_ID = originalClientId;
  }
});

test('refuse un compte Google sans email vérifié', async () => {
  const originalClientId = process.env.GOOGLE_CLIENT_ID;
  const originalVerify = OAuth2Client.prototype.verifyIdToken;
  const originalQuery = pool.query;
  process.env.GOOGLE_CLIENT_ID = 'test-google-client-id';
  OAuth2Client.prototype.verifyIdToken = async () => ({
    getPayload: () => ({
      sub: 'google-sub-unverified',
      email: 'unverified@example.com',
      email_verified: false,
    }),
  });
  pool.query = async () => {
    throw new Error('La base ne doit pas être consultée pour un email non vérifié');
  };

  try {
    const response = await fetch(`${baseUrl}/api/auth/google`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id_token: 'test-google-id-token' }),
    });

    assert.equal(response.status, 401);
  } finally {
    OAuth2Client.prototype.verifyIdToken = originalVerify;
    pool.query = originalQuery;
    if (originalClientId === undefined) delete process.env.GOOGLE_CLIENT_ID;
    else process.env.GOOGLE_CLIENT_ID = originalClientId;
  }
});
