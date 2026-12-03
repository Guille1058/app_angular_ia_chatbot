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
  });
});
