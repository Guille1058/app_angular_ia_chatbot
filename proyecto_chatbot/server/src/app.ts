import express, { type ErrorRequestHandler, type Express } from 'express';
import type { StoryGenerator } from './gemini.ts';
import { validateStoryRequest } from './story.ts';

const handleBodyError: ErrorRequestHandler = (error, _req, res, next) => {
  if (error.type === 'entity.parse.failed') {
    res.status(400).json({ error: 'El cuerpo de la petición no es un JSON válido.' });
  } else if (error.type === 'entity.too.large') {
    res.status(413).json({ error: 'La petición es demasiado grande.' });
  } else {
    next(error);
  }
};

export function createApp(generateStory: StoryGenerator): Express {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '10kb' }));
  app.use(handleBodyError);

  app.post('/api/stories', async (req, res) => {
    const result = validateStoryRequest(req.body);
    if (!result.ok) {
      res.status(400).json({ error: 'Revisa los datos del cuento.', fields: result.errors });
      return;
    }

    try {
      res.json(await generateStory(result.value));
    } catch (error) {
      console.error(
        'Error al generar el cuento:',
        error instanceof Error ? error.message : 'desconocido',
      );
      res.status(502).json({ error: 'No se ha podido generar el cuento. Inténtalo de nuevo.' });
    }
  });

  return app;
}
