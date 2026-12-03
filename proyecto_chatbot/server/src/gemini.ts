import { GoogleGenAI } from '@google/genai';
import { SYSTEM_PROMPT } from './prompt.ts';
import {
  parseStoryResponse,
  type ChatRequest,
  type StoryRequest,
  type StoryResponse,
} from './story.ts';

export type StoryGenerator = (request: StoryRequest | ChatRequest) => Promise<StoryResponse>;

export function withFallback(generators: StoryGenerator[]): StoryGenerator {
  return async (request) => {
    let lastError: unknown;
    for (const generate of generators) {
      try {
        return await generate(request);
      } catch (error) {
        console.warn('Intento fallido:', error instanceof Error ? error.message : 'desconocido');
        lastError = error;
      }
    }
    throw lastError;
  };
}

export function createGeminiGenerator(apiKey: string, models: string[]): StoryGenerator {
  const ai = new GoogleGenAI({ apiKey, httpOptions: { timeout: 15_000 } });

  const generateWith =
    (model: string): StoryGenerator =>
    async (request) => {
      const response = await ai.models.generateContent({
        model,
        contents: JSON.stringify(request),
        config: {
          systemInstruction: SYSTEM_PROMPT,
          responseMimeType: 'application/json',
        },
      });
      const story = parseStoryResponse(response.text ?? '');
      console.log(`Respuesta generada con ${model}`);
      return story;
    };

  return withFallback(models.map(generateWith));
}
