import {
  HttpClient,
  HttpDownloadProgressEvent,
  HttpEventType,
  HttpResponse,
} from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

type StreamSubscriber = { next(value: string): void };

@Injectable({
  providedIn: 'root',
})
export class CoverLetterApi {
  private readonly http = inject(HttpClient);
  private readonly streamEndpoint = `${environment.apiBaseUrl}/api/cover-letter/generate/stream`;

  generateCoverLetterStream(resume: File, jobDescription: string): Observable<string> {
    const description = jobDescription.trim();
    if (!description) {
      return new Observable<string>((subscriber) => {
        subscriber.error(new Error('Job description is required'));
      });
    }

    return new Observable<string>((subscriber) => {
      const formData = new FormData();
      formData.append('resume', resume, resume.name);
      formData.append('jobDescription', description);

      let processedTextLength = 0;
      let buffer = '';

      const subscription = this.http
        .request('POST', this.streamEndpoint, {
          body: formData,
          observe: 'events',
          reportProgress: true,
          responseType: 'text',
          headers: {
            Accept: 'text/event-stream',
          },
        })
        .subscribe({
          next: (event) => {
            if (event.type === HttpEventType.DownloadProgress) {
              const partialText = (event as HttpDownloadProgressEvent).partialText ?? '';
              if (partialText.length > processedTextLength) {
                const nextChunk = partialText.slice(processedTextLength);
                processedTextLength = partialText.length;
                ({ buffer } = this.pushChunk(nextChunk, buffer, subscriber));
              }
              return;
            }

            if (event.type === HttpEventType.Response) {
              const response = event as HttpResponse<string>;
              const body = response.body ?? '';

              if (body.length > processedTextLength) {
                const nextChunk = body.slice(processedTextLength);
                ({ buffer } = this.pushChunk(nextChunk, buffer, subscriber));
              }

              // Flush last line in case stream ended without trailing newline.
              const tailPayload = this.extractStreamPayload(buffer);
              if (tailPayload !== null) {
                subscriber.next(tailPayload);
              }

              subscriber.complete();
            }
          },
          error: (error: unknown) => {
            if (error instanceof DOMException && error.name === 'AbortError') {
              return;
            }
            subscriber.error(error);
          },
        });

      return () => subscription.unsubscribe();
    });
  }

  private pushChunk(
    chunk: string,
    currentBuffer: string,
    subscriber: StreamSubscriber,
  ): { buffer: string } {
    let buffer = currentBuffer + chunk;

    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';

    for (const rawLine of lines) {
      const payload = this.extractStreamPayload(rawLine);
      if (payload !== null) {
        subscriber.next(payload);
      }
    }

    return { buffer };
  }

  private extractStreamPayload(rawData: string): string | null {
    const trimmed = rawData.trim();
    if (!trimmed || trimmed === '[DONE]') {
      return null;
    }

    // Support accidental SSE formatting too: data: {"text":"..."}
    const normalized = trimmed.startsWith('data:')
      ? trimmed.slice(5).trimStart()
      : trimmed;

    try {
      const parsed = JSON.parse(normalized) as unknown;
      if (this.isRecord(parsed) && typeof parsed['text'] === 'string') {
        return parsed['text'];
      }
      return null;
    } catch {
      return null;
    }
  }

  private isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null;
  }
}
