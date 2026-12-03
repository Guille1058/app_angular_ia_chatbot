import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { App } from './app';

const request = {
  name: 'Luna',
  age: 6,
  theme: 'Un bosque mágico',
  moral: 'Pedir ayuda es de valientes',
  length: 'corta',
};

describe('App', () => {
  let fixture: ComponentFixture<App>;
  let page: HTMLElement;
  let http: HttpTestingController;

  beforeEach(async () => {
    // jsdom does not implement scrollIntoView.
    Element.prototype.scrollIntoView = () => {};
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    fixture = TestBed.createComponent(App);
    page = fixture.nativeElement;
    http = TestBed.inject(HttpTestingController);
    document.body.append(page);
    await fixture.whenStable();
  });

  afterEach(() => http.verify());

  function fill(id: string, value: string): void {
    const control = page.querySelector<HTMLInputElement>(`#${id}`)!;
    control.value = value;
    control.dispatchEvent(new Event('input'));
  }

  async function submit(): Promise<void> {
    page.querySelector<HTMLButtonElement>('button')!.click();
    await fixture.whenStable();
  }

  async function submitValidForm(): Promise<void> {
    fill('name', request.name);
    fill('theme', request.theme);
    fill('moral', request.moral);
    await submit();
  }

  const status = () => page.querySelector('[role=status]')!.textContent;

  it('no envía el formulario vacío y lleva el foco al primer error', async () => {
    await submit();

    http.expectNone('/api/stories');
    expect(page.querySelector('#name-error')!.textContent).toContain('Escribe un nombre');
    expect(document.activeElement?.id).toBe('name');
  });

  it('no acepta espacios en blanco ni edades fuera de rango', async () => {
    fill('name', '   ');
    fill('age', '13');
    await submit();

    expect(page.querySelector('#name-error')!.textContent).toContain('Escribe un nombre');
    expect(page.querySelector('#age-error')!.textContent).toContain('entre 3 y 12');
  });

  it('no acepta textos sin letras ni datos de contacto', async () => {
    fill('name', '123 !!!');
    fill('theme', 'escribir a ana@example.com');
    fill('moral', 'llamar al 612 345 678');
    await submit();

    http.expectNone('/api/stories');
    expect(page.querySelector('#name-error')!.textContent).toContain('Escribe un nombre');
    expect(page.querySelector('#theme-error')!.textContent).toContain('No incluyas correos');
    expect(page.querySelector('#moral-error')!.textContent).toContain('No incluyas correos');
  });

  it('muestra el cuento con título, párrafos y moraleja', async () => {
    await submitValidForm();
    expect(status()).toContain('Escribiendo');

    const call = http.expectOne('/api/stories');
    expect(call.request.body).toEqual(request);
    call.flush({ type: 'story', title: 'Luna', paragraphs: ['Uno', 'Dos'], moral: 'Ayudar' });
    await fixture.whenStable();

    expect(page.querySelector('h2')!.textContent).toBe('Luna');
    expect(page.querySelectorAll('article p').length).toBe(3);
    expect(page.querySelector('.moral')!.textContent).toContain('Ayudar');
    expect(document.activeElement).toBe(page.querySelector('h2'));
  });

  it('no envía otra petición mientras se crea el cuento', async () => {
    await submitValidForm();
    await submit();

    http.expectOne('/api/stories');
  });

  it('avisa si el cuento tarda más de lo normal', async () => {
    vi.useFakeTimers();
    try {
      fill('name', request.name);
      fill('theme', request.theme);
      fill('moral', request.moral);
      page.querySelector<HTMLButtonElement>('button')!.click();
      await vi.advanceTimersByTimeAsync(9_000);
      expect(status()).toContain('Escribiendo');
      await vi.advanceTimersByTimeAsync(2_000);
      expect(status()).toContain('tardando más de lo normal');
    } finally {
      vi.useRealTimers();
    }
    http.expectOne('/api/stories');
  });

  it('muestra la redirección del asistente', async () => {
    await submitValidForm();
    http.expectOne('/api/stories').flush({ type: 'redirect', message: 'Hablemos del cuento' });
    await fixture.whenStable();

    expect(status()).toBe('Hablemos del cuento');
  });

  it('muestra el error del servidor, o uno propio si no hay conexión', async () => {
    await submitValidForm();
    http
      .expectOne('/api/stories')
      .flush({ error: 'No se ha podido generar' }, { status: 502, statusText: 'Bad Gateway' });
    await fixture.whenStable();
    expect(status()).toBe('No se ha podido generar');

    await submit();
    http.expectOne('/api/stories').error(new ProgressEvent('error'));
    await fixture.whenStable();
    expect(status()).toContain('No hay conexión');

    await submit();
    http
      .expectOne('/api/stories')
      .flush({ error: new SyntaxError('x') }, { status: 500, statusText: 'Error' });
    await fixture.whenStable();
    expect(status()).toContain('No hay conexión');
  });

  describe('con un cuento creado', () => {
    const story = { type: 'story', title: 'Luna', paragraphs: ['Uno'], moral: 'Ayudar' };

    beforeEach(async () => {
      await submitValidForm();
      http.expectOne('/api/stories').flush(story);
      await fixture.whenStable();
    });

    async function clickButton(text: string): Promise<void> {
      [...page.querySelectorAll('button')]
        .find((button) => button.textContent!.trim() === text)!
        .click();
      await fixture.whenStable();
    }

    it('pide cambios sobre la última versión del cuento', async () => {
      fill('draft', 'Añade un dragón');
      await clickButton('Pedir cambio');

      const call = http.expectOne('/api/stories/chat');
      expect(call.request.body).toEqual({ story, age: 6, message: 'Añade un dragón' });
      expect(page.querySelector('.request')!.textContent).toContain('Añade un dragón');
      const changed = { ...story, title: 'Luna y el dragón' };
      call.flush(changed);
      await fixture.whenStable();

      expect(page.querySelectorAll('article').length).toBe(2);
      expect(page.querySelector<HTMLInputElement>('#draft')!.value).toBe('');
      expect(page.querySelector('#draft-error')!.textContent!.trim()).toBe('');

      await clickButton('Cambia el final');
      const next = http.expectOne('/api/stories/chat');
      expect(next.request.body.story).toEqual(changed);
    });

    it('no envía una petición vacía', async () => {
      await clickButton('Pedir cambio');

      http.expectNone('/api/stories/chat');
      expect(page.querySelector('#draft-error')!.textContent).toContain('Escribe qué quieres');
    });

    it('conserva el cuento y devuelve el texto al campo si falla el cambio', async () => {
      fill('draft', 'Añade un dragón');
      await clickButton('Pedir cambio');
      http
        .expectOne('/api/stories/chat')
        .flush({ error: 'No se ha podido' }, { status: 502, statusText: 'Bad Gateway' });
      await fixture.whenStable();

      expect(status()).toBe('No se ha podido');
      expect(page.querySelectorAll('article').length).toBe(1);
      expect(page.querySelector('.request')).toBeNull();
      expect(page.querySelector<HTMLInputElement>('#draft')!.value).toBe('Añade un dragón');
    });

    it('empieza de nuevo con el formulario vacío', async () => {
      await clickButton('Empezar de nuevo');

      expect(page.querySelector('article')).toBeNull();
      expect(page.querySelector('app-story-chat')).toBeNull();
      expect(page.querySelector<HTMLInputElement>('#name')!.value).toBe('');
      expect(page.querySelector('#name-error')!.textContent!.trim()).toBe('');
      expect(document.activeElement?.id).toBe('name');
    });
  });
});
