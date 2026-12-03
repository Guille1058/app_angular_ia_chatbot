import { Component, input } from '@angular/core';
import { FieldTree } from '@angular/forms/signals';

@Component({
  selector: 'app-field-error',
  template: `
    @let state = field()();
    @if (state.touched() && state.invalid()) {
      {{ state.errors()[0].message ?? 'Escribe un número.' }}
    }
  `,
  styles: `
    :host {
      display: block;
      font-weight: 700;
      color: var(--error);
    }
  `,
})
export class FieldError {
  readonly field = input.required<FieldTree<string> | FieldTree<number>>();
}
