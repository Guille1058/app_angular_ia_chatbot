const LENGTHS = ['corta', 'media', 'larga'] as const;

const MIN_AGE = 3;
const MAX_AGE = 12;
const MAX_CHARS = { name: 40, theme: 200, moral: 200 } as const;

export interface StoryRequest {
  name: string;
  age: number;
  theme: string;
  moral: string;
  length: (typeof LENGTHS)[number];
}

export type StoryResponse =
  | { type: 'story'; title: string; paragraphs: string[]; moral: string }
  | { type: 'redirect'; message: string };

export type FieldErrors = Partial<Record<keyof StoryRequest, string>>;

export type ValidationResult =
  { ok: true; value: StoryRequest } | { ok: false; errors: FieldErrors };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isFilledString(value: unknown): value is string {
  return typeof value === 'string' && value.trim() !== '';
}

export function validateStoryRequest(body: unknown): ValidationResult {
  const input = isRecord(body) ? body : {};
  const errors: FieldErrors = {};

  const readText = (field: keyof typeof MAX_CHARS): string => {
    const value = input[field];
    if (!isFilledString(value)) {
      errors[field] = 'Este campo es obligatorio.';
      return '';
    }
    const text = value.trim();
    if (text.length > MAX_CHARS[field]) {
      errors[field] = `No puede superar los ${MAX_CHARS[field]} caracteres.`;
    }
    return text;
  };

  const name = readText('name');
  const theme = readText('theme');
  const moral = readText('moral');

  const age = input['age'];
  const validAge =
    typeof age === 'number' && Number.isInteger(age) && age >= MIN_AGE && age <= MAX_AGE;
  if (!validAge) {
    errors.age = `La edad debe ser un número entero entre ${MIN_AGE} y ${MAX_AGE}.`;
  }

  const length = LENGTHS.find((option) => option === input['length']);
  if (!length) {
    errors.length = `La longitud debe ser una de estas: ${LENGTHS.join(', ')}.`;
  }

  if (!validAge || !length || Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }
  return { ok: true, value: { name, age, theme, moral, length } };
}

export function parseStoryResponse(text: string): StoryResponse {
  const data: unknown = JSON.parse(text);

  if (isRecord(data)) {
    const { type, title, paragraphs, moral, message } = data;
    if (
      type === 'story' &&
      isFilledString(title) &&
      isFilledString(moral) &&
      Array.isArray(paragraphs) &&
      paragraphs.length > 0 &&
      paragraphs.every(isFilledString)
    ) {
      return { type, title, paragraphs, moral };
    }
    if (type === 'redirect' && isFilledString(message)) {
      return { type, message };
    }
  }
  throw new Error('La respuesta de Gemini no tiene el formato esperado.');
}
