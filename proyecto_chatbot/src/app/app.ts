import {
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Story, StoryRequest } from './story/story';
import { StoryForm } from './story/story-form';
import { StoryService } from './story/story-service';
import { StoryView } from './story/story-view';

type StoryState =
  | { status: 'idle' | 'loading' }
  | { status: 'ready'; story: Story }
  | { status: 'notice'; message: string };

@Component({
  imports: [StoryForm, StoryView],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  private readonly storyService = inject(StoryService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly status = viewChild.required<ElementRef<HTMLElement>>('status');

  protected readonly state = signal<StoryState>({ status: 'idle' });

  protected readonly message = computed(() => {
    const state = this.state();
    switch (state.status) {
      case 'idle':
        return 'Completa la frase y aquí aparecerá tu cuento.';
      case 'loading':
        return 'Escribiendo tu cuento…';
      case 'notice':
        return state.message;
      case 'ready':
        return '';
    }
  });

  protected createStory(request: StoryRequest): void {
    this.state.set({ status: 'loading' });
    this.status().nativeElement.scrollIntoView({ block: 'nearest' });
    this.storyService
      .create(request)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) =>
          this.state.set(
            response.type === 'story'
              ? { status: 'ready', story: response }
              : { status: 'notice', message: response.message },
          ),
        error: (error: Error) => this.state.set({ status: 'notice', message: error.message }),
      });
  }
}
