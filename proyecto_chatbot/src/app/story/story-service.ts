import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, Observable, throwError } from 'rxjs';
import { StoryRequest, StoryResponse } from './story';

const CONNECTION_ERROR =
  'No hay conexión con el cuentacuentos. Comprueba que el servidor está en marcha y vuelve a intentarlo.';

@Injectable({ providedIn: 'root' })
export class StoryService {
  private readonly http = inject(HttpClient);

  create(request: StoryRequest): Observable<StoryResponse> {
    return this.http
      .post<StoryResponse>('/api/stories', request)
      .pipe(
        catchError((response: HttpErrorResponse) =>
          throwError(() => new Error(response.error?.error ?? CONNECTION_ERROR)),
        ),
      );
  }
}
