import { maxLength, pattern, required, SchemaPath, validate } from '@angular/forms/signals';

const CONTACT_DATA = /\S@\S|(\d[\s.-]?){9}/;

/** Keep in sync with the text validation in server/src/story.ts. */
export function textRules(path: SchemaPath<string>, limit: number, message: string): void {
  required(path, { message });
  pattern(path, /\p{L}/u, { message });
  maxLength(path, limit, { message: `Usa ${limit} caracteres como máximo.` });
  validate(path, ({ value }) =>
    CONTACT_DATA.test(value())
      ? { kind: 'contactData', message: 'No incluyas correos ni teléfonos.' }
      : null,
  );
}
