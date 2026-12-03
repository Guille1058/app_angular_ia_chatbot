import { Component, input, output, signal } from '@angular/core';
import {
  form,
  FormField,
  FormRoot,
  max,
  maxLength,
  min,
  pattern,
  required,
  validate,
} from '@angular/forms/signals';
import { FieldError } from './field-error';
import { StoryRequest } from './story';

const AGE_ERROR = { message: 'Escribe una edad entre 3 y 12 años, sin decimales.' };

@Component({
  selector: 'app-story-form',
  imports: [FieldError, FormField, FormRoot],
  templateUrl: './story-form.html',
  styleUrl: './story-form.css',
})
export class StoryForm {
  readonly loading = input(false);
  readonly create = output<StoryRequest>();

  protected readonly lengths = [
    { value: 'corta', label: 'corto' },
    { value: 'media', label: 'mediano' },
    { value: 'larga', label: 'largo' },
  ];

  private readonly model = signal<StoryRequest>({
    name: '',
    age: 6,
    theme: '',
    moral: '',
    length: 'corta',
  });

  protected readonly storyForm = form(
    this.model,
    (path) => {
      const texts = [
        { field: path.name, limit: 40, message: 'Escribe un nombre inventado.' },
        { field: path.theme, limit: 200, message: 'Cuenta qué aventura vivirá.' },
        { field: path.moral, limit: 200, message: 'Escribe qué aprenderá.' },
      ];
      for (const { field, limit, message } of texts) {
        required(field, { message });
        pattern(field, /\S/, { message });
        maxLength(field, limit, { message: `Usa ${limit} caracteres como máximo.` });
      }
      min(path.age, 3, AGE_ERROR);
      max(path.age, 12, AGE_ERROR);
      validate(path.age, ({ value }) =>
        Number.isInteger(value()) ? null : { kind: 'integer', ...AGE_ERROR },
      );
    },
    {
      submission: {
        action: async () => {
          if (!this.loading()) this.create.emit(this.model());
        },
        onInvalid: (field) => field().errorSummary()[0]?.fieldTree().focusBoundControl(),
      },
    },
  );
}
