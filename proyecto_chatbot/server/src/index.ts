import { createApp } from './app.ts';
import { createGeminiGenerator } from './gemini.ts';

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
  console.error('Falta GEMINI_API_KEY. Defínela en server/.env antes de arrancar.');
  process.exit(1);
}

const model = process.env.GEMINI_MODEL || 'gemini-3.8-flash';
const port = Number(process.env.PORT || 3000);

createApp(createGeminiGenerator(apiKey, model)).listen(port, 'localhost', (error) => {
  if (error) throw error;
  console.log(`Servidor disponible en http://localhost:${port}`);
});
