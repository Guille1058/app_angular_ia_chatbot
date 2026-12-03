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
import { finalize, Observable } from 'rxjs';
import { ChatEntry, StoryRequest, StoryResponse, UserMessage } from './story/story';
import { StoryChat } from './story/story-chat';
import { StoryForm } from './story/story-form';
import { StoryService } from './story/story-service';
import { StoryView } from './story/story-view';

const SLOW_AFTER_MS = 10_000;

@Component({
  imports: [StoryChat, StoryForm, StoryView],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  private readonly storyService = inject(StoryService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly status = viewChild.required<ElementRef<HTMLElement>>('status');
  private readonly storyForm = viewChild.required(StoryForm);

  protected readonly conversation = signal<ChatEntry[]>([]);
  protected readonly loading = signal(false);
  protected readonly draft = signal('');
  protected readonly error = signal('');
  private readonly slow = signal(false);
  private readonly age = signal(0);

  protected readonly currentStory = computed(() =>
    this.conversation()
      .filter((entry) => entry.type === 'story')
      .at(-1),
  );

  protected readonly message = computed(() => {
    if (this.loading()) {
      return this.slow()
        ? 'Está tardando más de lo normal, pero seguimos escribiendo…'
        : 'Escribiendo tu cuento…';
    }
    if (this.error()) return this.error();
    const last = this.conversation().at(-1);
    if (!last) return 'Completa la frase y aquí aparecerá tu cuento.';
    return last.type === 'redirect' ? last.message : '';
  });

  protected createStory(request: StoryRequest): void {
    this.load(this.storyService.create(request), (response) => {
      if (response.type === 'story') {
        this.age.set(request.age);
        this.conversation.set([response]);
      } else {
        this.conversation.update((entries) => [...entries, response]);
      }
    });
  }

  protected adjustStory(message: string): void {
    const story = this.currentStory();
    if (!story) return;

    const userMessage: UserMessage = { type: 'user', message };
    this.conversation.update((entries) => [...entries, userMessage]);
    this.load(
      this.storyService.adjust({ story, age: this.age(), message }),
      (response) => this.conversation.update((entries) => [...entries, response]),
      () => {
        this.conversation.update((entries) => entries.filter((entry) => entry !== userMessage));
        this.draft.set(message);
      },
    );
  }

  protected restart(): void {
    this.conversation.set([]);
    this.error.set('');
    this.draft.set('');
    this.storyForm().reset();
  }

  private load(
    response$: Observable<StoryResponse>,
    onResponse: (response: StoryResponse) => void,
    onError?: () => void,
  ): void {
    this.loading.set(true);
    this.slow.set(false);
    const slowTimer = setTimeout(() => this.slow.set(true), SLOW_AFTER_MS);
    this.error.set('');
    this.status().nativeElement.scrollIntoView({ block: 'nearest' });
    response$
      .pipe(
        finalize(() => {
          clearTimeout(slowTimer);
          this.loading.set(false);
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: onResponse,
        error: (error: Error) => {
          this.error.set(error.message);
          onError?.();
        },
      });
  }
}
