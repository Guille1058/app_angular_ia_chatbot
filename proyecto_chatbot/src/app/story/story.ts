export type StoryLength = 'corta' | 'media' | 'larga';

export interface StoryRequest {
  name: string;
  age: number;
  theme: string;
  moral: string;
  length: StoryLength;
}

export interface Story {
  type: 'story';
  title: string;
  paragraphs: string[];
  moral: string;
}

export interface Redirect {
  type: 'redirect';
  message: string;
}

export type StoryResponse = Story | Redirect;
