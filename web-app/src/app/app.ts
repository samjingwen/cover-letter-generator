import { Component, signal } from '@angular/core';
import { CoverLetterGenerator } from './features/cover-letter-generator/cover-letter-generator';

@Component({
  selector: 'app-root',
  imports: [CoverLetterGenerator],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  protected readonly title = signal('web-app');
}
