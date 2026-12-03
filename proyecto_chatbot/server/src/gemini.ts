import { GoogleGenAI } from '@google/genai';
import { SYSTEM_PROMPT } from './prompt.ts';
import { parseStoryResponse, type StoryRequest, type StoryResponse } from './story.ts';

export type StoryGenerator = (request: StoryRequest) => Promise<StoryResponse>;

export function createGeminiGenerator(apiKey: string, model: string): StoryGenerator {
  const ai = new GoogleGenAI({ apiKey, httpOptions: { timeout: 60_000 } });

  return async (request) => {
    const response = await ai.models.generateContent({
      model,
      contents: JSON.stringify(request),
      config: {
        systemInstruction: SYSTEM_PROMPT,
        responseMimeType: 'application/json',
      },
    });
    return parseStoryResponse(response.text ?? '');
  };
}
