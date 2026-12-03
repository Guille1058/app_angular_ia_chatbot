const LENGTHS = ['corta', 'media', 'larga'] as const;

const MIN_AGE = 3;
const MAX_AGE = 12;
const MAX_CHARS = { name: 40, theme: 200, moral: 200 } as const;
const MAX_MESSAGE_CHARS = 300;
const HAS_LETTER = /\p{L}/u;
const CONTACT_DATA = /\S@\S|(\d[\s.-]?){9}/;
const AGE_ERROR = `La edad debe ser un número entero entre ${MIN_AGE} y ${MAX_AGE}.`;

export interface StoryRequest {
  name: string;
  age: number;
  theme: string;
  moral: string;
  length: (typeof LENGTHS)[number];
}

export interface Story {
  type: 'story';
  title: string;
  paragraphs: string[];
  moral: string;
}

export interface ChatRequest {
  story: Story;
  age: number;
  message: string;
}

export type StoryResponse = Story | { type: 'redirect'; message: string };

type FieldErrors<T> = Partial<Record<keyof T, string>>;

export type ValidationResult<T> = { ok: true; value: T } | { ok: false; errors: FieldErrors<T> };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isFilledString(value: unknown): value is string {
  return typeof value === 'string' && value.trim() !== '';
}

function textError(value: unknown, maxChars: number): string | undefined {
  if (typeof value !== 'string' || !HAS_LETTER.test(value)) {
    return 'Este campo es obligatorio y debe contener letras.';
  }
  if (value.trim().length > maxChars) return `No puede superar los ${maxChars} caracteres.`;
  if (CONTACT_DATA.test(value)) return 'No incluyas correos ni teléfonos.';
  return undefined;
}

function isValidAge(value: unknown): value is number {
  return Number.isInteger(value) && Number(value) >= MIN_AGE && Number(value) <= MAX_AGE;
}

function readStory(value: unknown): Story | undefined {
  if (!isRecord(value)) return undefined;
  const { type, title, paragraphs, moral } = value;
  return type === 'story' &&
    isFilledString(title) &&
    isFilledString(moral) &&
    Array.isArray(paragraphs) &&
    paragraphs.length > 0 &&
    paragraphs.every(isFilledString)
    ? { type, title, paragraphs, moral }
    : undefined;
}

export function validateStoryRequest(body: unknown): ValidationResult<StoryRequest> {
  const input = isRecord(body) ? body : {};
  const errors: FieldErrors<StoryRequest> = {};

  const readText = (field: keyof typeof MAX_CHARS): string => {
    const error = textError(input[field], MAX_CHARS[field]);
    if (error) errors[field] = error;
    return String(input[field]).trim();
  };

  const name = readText('name');
  const theme = readText('theme');
  const moral = readText('moral');

  const age = input['age'];
  if (!isValidAge(age)) {
    errors.age = AGE_ERROR;
  }

  const length = LENGTHS.find((option) => option === input['length']);
  if (!length) {
    errors.length = `La longitud debe ser una de estas: ${LENGTHS.join(', ')}.`;
  }

  if (!isValidAge(age) || !length || Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }
  return { ok: true, value: { name, age, theme, moral, length } };
}

export function validateChatRequest(body: unknown): ValidationResult<ChatRequest> {
  const input = isRecord(body) ? body : {};
  const errors: FieldErrors<ChatRequest> = {};

  const story = readStory(input['story']);
  if (!story) {
    errors.story = 'Falta el cuento que quieres cambiar.';
  }

  const age = input['age'];
  if (!isValidAge(age)) {
    errors.age = AGE_ERROR;
  }

  const messageError = textError(input['message'], MAX_MESSAGE_CHARS);
  if (messageError) errors.message = messageError;

  if (!story || !isValidAge(age) || messageError) {
    return { ok: false, errors };
  }
  return { ok: true, value: { story, age, message: String(input['message']).trim() } };
}

export function parseStoryResponse(text: string): StoryResponse {
  const data: unknown = JSON.parse(text);

  const story = readStory(data);
  if (story) return story;

  if (isRecord(data) && data['type'] === 'redirect' && isFilledString(data['message'])) {
    return { type: 'redirect', message: data['message'] };
  }
  throw new Error('La respuesta de Gemini no tiene el formato esperado.');
}
