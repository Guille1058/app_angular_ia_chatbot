import { createApp } from './app.ts';
import { createGeminiGenerator } from './gemini.ts';

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
  console.error('Falta GEMINI_API_KEY. Defínela en server/.env antes de arrancar.');
  process.exit(1);
}

const DEFAULT_MODELS =
  'gemini-3.5-flash-lite,gemini-3.1-flash-lite,gemini-3.5-flash-lite,gemini-3.8-flash';
const models = (process.env.GEMINI_MODELS || DEFAULT_MODELS).split(',').map((name) => name.trim());
const port = Number(process.env.PORT || 3000);

createApp(createGeminiGenerator(apiKey, models)).listen(port, 'localhost', (error) => {
  if (error) throw error;
  console.log(`Servidor disponible en http://localhost:${port}`);
});
