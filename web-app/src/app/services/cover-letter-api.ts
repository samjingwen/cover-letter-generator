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
      let eventDataLines: string[] = [];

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
            console.log('Event:', event);
            if (event.type === HttpEventType.DownloadProgress) {
              const partialText = (event as HttpDownloadProgressEvent).partialText ?? '';
              if (partialText.length > processedTextLength) {
                const nextChunk = partialText.slice(processedTextLength);
                processedTextLength = partialText.length;
                ({ buffer, eventDataLines } = this.pushChunk(
                  nextChunk,
                  buffer,
                  eventDataLines,
                  subscriber,
                ));
              }
              return;
            }

            if (event.type === HttpEventType.Response) {
              const response = event as HttpResponse<string>;
              const body = response.body ?? '';

              if (body.length > processedTextLength) {
                const nextChunk = body.slice(processedTextLength);
                ({ buffer, eventDataLines } = this.pushChunk(
                  nextChunk,
                  buffer,
                  eventDataLines,
                  subscriber,
                ));
              }

              if (eventDataLines.length > 0) {
                const payload = this.extractStreamPayload(eventDataLines.join('\n'));
                if (payload !== null) {
                  subscriber.next(payload);
                }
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
    currentEventDataLines: string[],
    subscriber: StreamSubscriber,
  ): { buffer: string; eventDataLines: string[] } {
    let buffer = currentBuffer + chunk;
    let eventDataLines = currentEventDataLines;

    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';

    for (const rawLine of lines) {
      const line = rawLine.trimEnd();

      if (line === '') {
        if (eventDataLines.length > 0) {
          const payload = this.extractStreamPayload(eventDataLines.join('\n'));
          if (payload !== null) {
            subscriber.next(payload);
          }
          eventDataLines = [];
        }
        continue;
      }

      if (line.startsWith('data:')) {
        eventDataLines = [...eventDataLines, line.slice(5).trimStart()];
      }
    }

    return { buffer, eventDataLines };
  }

  private extractStreamPayload(rawData: string): string | null {
    const trimmed = rawData.trim();
    if (!trimmed || trimmed === '[DONE]') {
      return null;
    }

    if (!this.looksLikeJson(trimmed)) {
      return rawData;
    }

    try {
      const parsed = JSON.parse(trimmed) as unknown;
      return this.pickTextFromUnknown(parsed) ?? rawData;
    } catch {
      return rawData;
    }
  }

  private looksLikeJson(value: string): boolean {
    return (
      (value.startsWith('{') && value.endsWith('}')) ||
      (value.startsWith('[') && value.endsWith(']'))
    );
  }

  private pickTextFromUnknown(value: unknown): string | null {
    if (typeof value === 'string') {
      return value;
    }

    if (Array.isArray(value)) {
      for (const item of value) {
        const text = this.pickTextFromUnknown(item);
        if (text) {
          return text;
        }
      }
      return null;
    }

    if (!this.isRecord(value)) {
      return null;
    }

    const directText =
      this.pickTextFromKey(value, 'data') ??
      this.pickTextFromKey(value, 'content') ??
      this.pickTextFromKey(value, 'text') ??
      this.pickTextFromKey(value, 'value') ??
      this.pickTextFromKey(value, 'chunk') ??
      this.pickTextFromKey(value, 'message') ??
      this.pickTextFromKey(value, 'delta') ??
      this.pickTextFromKey(value, 'output');

    if (directText) {
      return directText;
    }

    for (const nestedValue of Object.values(value)) {
      const text = this.pickTextFromUnknown(nestedValue);
      if (text) {
        return text;
      }
    }

    return null;
  }

  private pickTextFromKey(record: Record<string, unknown>, key: string): string | null {
    if (!(key in record)) {
      return null;
    }
    return this.pickTextFromUnknown(record[key]);
  }

  private isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null;
  }
}
