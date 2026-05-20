const express = require('express');
const cors = require('cors');
const pool = require('./db');
require('dotenv').config();

const app = express();

// Middlewares
app.use(cors());
app.use(express.json());

// Ruta base
app.get('/', (req, res) => {
  res.json({ mensaje: 'API REST de clientes funcionando correctamente' });
});

// Ruta para probar conexión con MySQL
app.get('/test-db', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT 1 AS conexion');
    res.json({
      mensaje: 'Conexión a MySQL exitosa',
      resultado: rows
    });
  } catch (error) {
    console.error('Error de conexión a MySQL:', error);
    res.status(500).json({
      error: 'No se pudo conectar a la base de datos'
    });
  }
});

// Crear cliente
app.post('/clientes', async (req, res) => {
  try {
    const { nombre, email, telefono } = req.body;

    if (!nombre || !email) {
      return res.status(400).json({
        error: 'Nombre y email son obligatorios'
      });
    }

    const [existe] = await pool.query(
      'SELECT id_cliente FROM cliente WHERE email = ?',
      [email]
    );

    if (existe.length > 0) {
      return res.status(409).json({
        error: 'El correo ya existe'
      });
    }

    const [resultado] = await pool.query(
      'INSERT INTO cliente (nombre, email, telefono, created_at) VALUES (?, ?, ?, NOW())',
      [nombre, email, telefono || null]
    );

    res.status(201).json({
      mensaje: 'Cliente creado correctamente',
      id_cliente: resultado.insertId
    });
  } catch (error) {
    console.error('Error al crear cliente:', error);
    res.status(500).json({
      error: 'Error interno del servidor'
    });
  }
});
app.get('/clientes', async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT * FROM cliente ORDER BY id_cliente ASC'
    );

    res.json(rows);
  } catch (error) {
    console.error('Error al listar clientes:', error);
    res.status(500).json({
      error: 'Error interno del servidor'
    });
  }
});
app.get('/clientes/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const [rows] = await pool.query(
      'SELECT * FROM cliente WHERE id_cliente = ?',
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        error: 'Cliente no encontrado'
      });
    }

    res.json(rows[0]);
  } catch (error) {
    console.error('Error al buscar cliente por id:', error);
    res.status(500).json({
      error: 'Error interno del servidor'
    });
  }
});
app.put('/clientes/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { nombre, email, telefono } = req.body;

    if (!nombre || !email) {
      return res.status(400).json({
        error: 'Nombre y email son obligatorios'
      });
    }

    const [cliente] = await pool.query(
      'SELECT * FROM cliente WHERE id_cliente = ?',
      [id]
    );

    if (cliente.length === 0) {
      return res.status(404).json({
        error: 'Cliente no encontrado'
      });
    }

    const [duplicado] = await pool.query(
      'SELECT id_cliente FROM cliente WHERE email = ? AND id_cliente <> ?',
      [email, id]
    );

    if (duplicado.length > 0) {
      return res.status(409).json({
        error: 'El correo ya existe en otro cliente'
      });
    }

    await pool.query(
      'UPDATE cliente SET nombre = ?, email = ?, telefono = ? WHERE id_cliente = ?',
      [nombre, email, telefono || null, id]
    );

    res.json({
      mensaje: 'Cliente actualizado correctamente'
    });
  } catch (error) {
    console.error('Error al actualizar cliente:', error);
    res.status(500).json({
      error: 'Error interno del servidor'
    });
  }
});
app.delete('/clientes/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const [cliente] = await pool.query(
      'SELECT * FROM cliente WHERE id_cliente = ?',
      [id]
    );

    if (cliente.length === 0) {
      return res.status(404).json({
        error: 'Cliente no encontrado'
      });
    }

    await pool.query(
      'DELETE FROM cliente WHERE id_cliente = ?',
      [id]
    );

    res.json({
      mensaje: 'Cliente eliminado correctamente'
    });
  } catch (error) {
    console.error('Error al eliminar cliente:', error);
    res.status(500).json({
      error: 'Error interno del servidor'
    });
  }
});
// Levantar servidor
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Servidor corriendo en http://localhost:${PORT}`);
});