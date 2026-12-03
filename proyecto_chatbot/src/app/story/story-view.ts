import { afterNextRender, Component, ElementRef, input, viewChild } from '@angular/core';
import { Story } from './story';

@Component({
  selector: 'app-story-view',
  template: `
    <article>
      <h2 #title tabindex="-1">{{ story().title }}</h2>
      @for (paragraph of story().paragraphs; track $index) {
        <p>{{ paragraph }}</p>
      }
      <p class="moral"><strong>Moraleja:</strong> {{ story().moral }}</p>
    </article>
  `,
  styleUrl: './story-view.css',
})
export class StoryView {
  readonly story = input.required<Story>();
  private readonly title = viewChild.required<ElementRef<HTMLElement>>('title');

  constructor() {
    // Moving focus announces the new story and scrolls to it on small screens.
    afterNextRender(() => this.title().nativeElement.focus());
  }
}
