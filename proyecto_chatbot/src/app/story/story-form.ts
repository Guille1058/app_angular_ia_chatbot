import { Component, input, output, signal } from '@angular/core';
import { form, FormField, FormRoot, max, min, validate } from '@angular/forms/signals';
import { FieldError } from './field-error';
import { StoryRequest } from './story';
import { textRules } from './text-rules';

const AGE_ERROR = { message: 'Escribe una edad entre 3 y 12 años, sin decimales.' };

const EMPTY_REQUEST: StoryRequest = {
  name: '',
  age: 6,
  theme: '',
  moral: '',
  length: 'corta',
};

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

  private readonly model = signal(EMPTY_REQUEST);

  protected readonly storyForm = form(
    this.model,
    (path) => {
      textRules(path.name, 40, 'Escribe un nombre inventado.');
      textRules(path.theme, 200, 'Cuenta qué aventura vivirá.');
      textRules(path.moral, 200, 'Escribe qué aprenderá.');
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

  reset(): void {
    this.storyForm().reset(EMPTY_REQUEST);
    this.storyForm.name().focusBoundControl();
  }
}
