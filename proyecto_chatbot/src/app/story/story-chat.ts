import { Component, input, model, output } from '@angular/core';
import { form, FormField, FormRoot } from '@angular/forms/signals';
import { FieldError } from './field-error';
import { textRules } from './text-rules';

@Component({
  selector: 'app-story-chat',
  imports: [FieldError, FormField, FormRoot],
  templateUrl: './story-chat.html',
  styleUrl: './story-chat.css',
})
export class StoryChat {
  readonly loading = input(false);
  readonly draft = model('');
  readonly ask = output<string>();
  readonly restart = output<void>();

  protected readonly suggestions = ['Hazlo más corto', 'Cambia el final', 'Añade un personaje'];

  protected readonly draftForm = form(
    this.draft,
    (path) => textRules(path, 300, 'Escribe qué quieres cambiar.'),
    {
      submission: {
        action: async () => this.send(this.draft()),
        onInvalid: (field) => field().focusBoundControl(),
      },
    },
  );

  protected send(message: string): void {
    if (this.loading()) return;
    this.draftForm().reset('');
    this.ask.emit(message);
  }
}
