const express = require('express');
const { MongoClient } = require('mongodb');
const { createClient } = require('redis');

const app = express();
const PORT = process.env.PORT || 3000;
const MONGO_URL = process.env.MONGO_URL || 'mongodb://localhost:27017';
const REDIS_URL = process.env.REDIS_URL || 'redis://localhost:6379';
const CACHE_TTL = 60; // secondes

const mongo = new MongoClient(MONGO_URL);
const redis = createClient({ url: REDIS_URL });
let products;

// GET /seed/products : ajoute les produits de dummyjson.com qui n'existent pas encore dans MongoDB
app.get('/seed/products', async (req, res) => {
  const start = Date.now();
  try {
    const r = await fetch('https://dummyjson.com/products?limit=0'); // limit=0 => tous les produits
    const { products: list } = await r.json();
    const ops = list.map((p) => ({
      updateOne: { filter: { id: p.id }, update: { $setOnInsert: p }, upsert: true },
    }));
    const result = await products.bulkWrite(ops);
    res.json({
      total: list.length,
      inserted: result.upsertedCount,
      alreadyPresent: list.length - result.upsertedCount,
      duration: `${Date.now() - start}ms`,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Cache Redis pour toutes les URL qui commencent par /products
app.use('/products', async (req, res, next) => {
  const start = Date.now();
  const key = req.originalUrl; // ex : /products?limit=5&skip=10
  try {
    const cached = await redis.get(key);
    if (cached) {
      return res.json({ ...JSON.parse(cached), cache: 'HIT', duration: `${Date.now() - start}ms` });
    }
  } catch (err) {
    console.error('Redis indisponible :', err.message);
  }
  const send = res.json.bind(res);
  res.json = (body) => {
    if (res.statusCode === 200) {
      redis.set(key, JSON.stringify(body), { EX: CACHE_TTL }).catch((e) => console.error(e.message));
    }
    return send({ ...body, cache: 'MISS', duration: `${Date.now() - start}ms` });
  };
  next();
});

// GET /products?limit=&skip= : produits lus dans MongoDB
app.get('/products', async (req, res) => {
  const limit = Math.max(parseInt(req.query.limit, 10) || 30, 0);
  const skip = Math.max(parseInt(req.query.skip, 10) || 0, 0);
  try {
    const items = await products
      .find({}, { projection: { _id: 0 } })
      .sort({ id: 1 })
      .skip(skip)
      .limit(limit)
      .toArray();
    const total = await products.countDocuments();
    res.json({ products: items, total, skip, limit });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

(async () => {
  await mongo.connect();
  products = mongo.db('tp_redis').collection('products');
  await products.createIndex({ id: 1 }, { unique: true });
  redis.on('error', (e) => console.error('Redis :', e.message));
  await redis.connect();
  app.listen(PORT, () => console.log(`API démarrée sur http://localhost:${PORT}`));
})().catch((err) => {
  console.error('Démarrage impossible :', err.message);
  process.exit(1);
});
