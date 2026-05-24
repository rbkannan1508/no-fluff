require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { validateRecipePage } = require('../validators.js');

const app = express();
const PORT = process.env.PORT || 3000;
const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
// Token safety: recipes are usually in the first portion of the page
const MAX_TEXT_LENGTH = 12000;

const SYSTEM_PROMPT =
  "You are a recipe extractor. Extract the 'Title', 'Ingredients' (as a list), and 'Instructions' (as a numbered list) from the user text. Ignore all personal stories and blog filler. Return ONLY valid JSON format: { \"title\": \"\", \"ingredients\": [], \"instructions\": [] }.";

app.use(express.json({ limit: '2mb' }));
app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);
      if (origin.startsWith('chrome-extension://')) return callback(null, true);
      if (/^http:\/\/localhost(:\d+)?$/.test(origin)) return callback(null, true);
      callback(new Error('Not allowed by CORS'));
    },
  })
);

app.post('/api/extract-recipe', async (req, res) => {
  const { text } = req.body;

  if (!text || typeof text !== 'string') {
    return res.status(400).json({ message: 'Missing page text.' });
  }

  const validation = validateRecipePage(text);
  if (!validation.ok) {
    return res.status(422).json({ message: validation.reason });
  }

  if (!OPENAI_API_KEY) {
    return res.status(500).json({ message: 'Server is missing OPENAI_API_KEY.' });
  }

  const truncatedText = text.slice(0, MAX_TEXT_LENGTH);

  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: truncatedText },
        ],
        temperature: 0.5,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      const detail = data?.error?.message || 'OpenAI request failed.';
      return res.status(502).json({ message: detail });
    }

    const rawContent = data.choices?.[0]?.message?.content;
    if (!rawContent) {
      return res.status(502).json({ message: 'No recipe content returned from model.' });
    }

    const cleanContent = rawContent.replace(/```json/g, '').replace(/```/g, '').trim();
    const recipe = JSON.parse(cleanContent);

    if (!recipe.title || !Array.isArray(recipe.ingredients) || !Array.isArray(recipe.instructions)) {
      return res.status(502).json({ message: 'Could not extract a valid recipe from this page.' });
    }

    return res.json({
      title: recipe.title,
      ingredients: recipe.ingredients,
      instructions: recipe.instructions,
    });
  } catch {
    return res.status(502).json({ message: 'Could not extract a recipe from this page.' });
  }
});

app.listen(PORT, () => {
  console.log(`No-Fluff server listening on http://localhost:${PORT}`);
});
