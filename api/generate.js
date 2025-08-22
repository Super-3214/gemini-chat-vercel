// api/generate.js

// Usamos require para dotenv, como antes.
require('dotenv').config();

// Usamos require para la librería de Google, como antes.
const { GoogleGenerativeAI } = require('@google/generative-ai');

// Obtenemos la API Key
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// --- CAMBIO PRINCIPAL AQUÍ ---
// En lugar de "export default async function handler...", usamos "module.exports = async (...) =>"
module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    const { prompt } = req.body;

    if (!prompt) {
      return res.status(400).json({ error: 'El prompt es obligatorio.' });
    }

const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash-latest" });
    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();

    res.status(200).json({ text });

  } catch (error) {
    console.error('Error al contactar la API de Gemini:', error);
    res.status(500).json({ error: 'Hubo un problema con el servidor.' });
  }
};