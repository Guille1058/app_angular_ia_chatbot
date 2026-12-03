import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, Observable, throwError } from 'rxjs';
import { ChatRequest, StoryRequest, StoryResponse } from './story';

const CONNECTION_ERROR =
  'No hay conexión con el cuentacuentos. Comprueba que el servidor está en marcha y vuelve a intentarlo.';

@Injectable({ providedIn: 'root' })
export class StoryService {
  private readonly http = inject(HttpClient);

  create(request: StoryRequest): Observable<StoryResponse> {
    return this.post('/api/stories', request);
  }

  adjust(request: ChatRequest): Observable<StoryResponse> {
    return this.post('/api/stories/chat', request);
  }

  private post(url: string, request: StoryRequest | ChatRequest): Observable<StoryResponse> {
    return this.http.post<StoryResponse>(url, request).pipe(
      catchError((response: HttpErrorResponse) => {
        const message: unknown = response.error?.error;
        return throwError(
          () => new Error(typeof message === 'string' ? message : CONNECTION_ERROR),
        );
      }),
    );
  }
}
