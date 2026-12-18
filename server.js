require('dotenv').config();

console.log("Prueba MONGODB_URI:", process.env.MONGODB_URI ? "ENCONTRADA" : "NO ENCONTRADA");
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: '5mb' }));
app.use(express.static(path.join(__dirname, 'public')));

const productSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  price: { type: String, default: '' },
  description: { type: String, default: '' },
  image: { type: String, required: true },
  createdAt: { type: Date, default: Date.now }
});

const Product = mongoose.model('Product', productSchema);

function requireAdmin(req, res, next) {
  const token = req.headers['x-admin-token'];
  if (!process.env.ADMIN_TOKEN || token !== process.env.ADMIN_TOKEN) {
    return res.status(401).json({ error: 'No autorizado' });
  }
  next();
}

app.post('/api/login', (req, res) => {
  const { user, pass } = req.body;
  if (user === process.env.ADMIN_USER && pass === process.env.ADMIN_PASS) {
    return res.json({ token: process.env.ADMIN_TOKEN });
  }
  res.status(401).json({ error: 'Credenciales inválidas' });
});

app.get('/api/productos', async (req, res) => {
  try {
    const items = await Product.find().sort({ createdAt: -1 });
    res.json(items);
  } catch (err) {
    res.status(500).json({ error: 'Error al consultar productos' });
  }
});

app.post('/api/productos', requireAdmin, async (req, res) => {
  try {
    const { name, price, description, image } = req.body;
    if (!name || !image) {
      return res.status(400).json({ error: 'Nombre e imagen son obligatorios' });
    }
    const created = await Product.create({ name, price, description, image });
    res.status(201).json(created);
  } catch (err) {
    res.status(500).json({ error: 'Error al guardar producto' });
  }
});

app.delete('/api/productos/:id', requireAdmin, async (req, res) => {
  try {
    await Product.findByIdAndDelete(req.params.id);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Error al eliminar producto' });
  }
});

mongoose
  .connect(process.env.MONGODB_URI)
  .then(() => {
    console.log('Conectado a MongoDB Atlas');
    app.listen(PORT, () => console.log(`Servidor en http://localhost:${PORT}`));
  })
  .catch((err) => console.error('Error de conexión a MongoDB:', err));
