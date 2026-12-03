import { ApiError } from '@google/genai';
import express, { type ErrorRequestHandler, type Express, type RequestHandler } from 'express';
import type { StoryGenerator } from './gemini.ts';
import {
  validateChatRequest,
  validateStoryRequest,
  type ChatRequest,
  type StoryRequest,
  type ValidationResult,
} from './story.ts';

function errorMessage(type: string, status: number): string {
  if (type === 'entity.too.large') return 'El cuento es demasiado largo para seguir cambiándolo.';
  return status < 500 ? 'El cuerpo de la petición no es un JSON válido.' : 'Error del servidor.';
}

function generationFailure(error: unknown): { status: number; message: string } {
  const providerStatus = error instanceof ApiError ? error.status : undefined;
  switch (providerStatus) {
    case 429:
    case 503:
    case 504:
      return {
        status: 503,
        message: 'Hay mucha gente pidiendo cuentos. Espera un minuto y vuelve a intentarlo.',
      };
    case 400:
    case 401:
    case 403:
      return {
        status: 500,
        message: 'El cuentacuentos no está bien configurado. Avisa a quien lo administra.',
      };
    default:
      return { status: 502, message: 'No se ha podido escribir el cuento. Vuelve a intentarlo.' };
  }
}

// Express only recognizes error handlers that declare four parameters.
const handleError: ErrorRequestHandler = (error, _req, res, _next) => {
  const status = error.status ?? 500;
  res.status(status).json({ error: errorMessage(error.type, status) });
};

export function createApp(generateStory: StoryGenerator): Express {
  const handle =
    <T extends StoryRequest | ChatRequest>(
      validate: (body: unknown) => ValidationResult<T>,
    ): RequestHandler =>
    async (req, res) => {
      const result = validate(req.body);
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
        const { status, message } = generationFailure(error);
        res.status(status).json({ error: message });
      }
    };

  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '32kb' }));

  app.post('/api/stories', handle(validateStoryRequest));
  app.post('/api/stories/chat', handle(validateChatRequest));
  app.use(handleError);

  return app;
}
