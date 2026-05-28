import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Subscription } from 'rxjs';
import { CoverLetterApi } from '../../services/cover-letter-api';

@Component({
  selector: 'app-cover-letter-generator',
  imports: [ReactiveFormsModule, FormsModule],
  templateUrl: './cover-letter-generator.html',
  styleUrl: './cover-letter-generator.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CoverLetterGenerator {
  private readonly coverLetterApi = inject(CoverLetterApi);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly jobDescription = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required],
  });

  protected readonly selectedFile = signal<File | null>(null);
  protected readonly generatedText = signal('');
  protected readonly errorMessage = signal('');
  protected readonly isGenerating = signal(false);
  private activeStreamSubscription: Subscription | null = null;

  private readonly jobDescriptionText = toSignal(this.jobDescription.valueChanges, {
    initialValue: this.jobDescription.value,
  });

  protected readonly selectedFileName = computed(
    () => this.selectedFile()?.name ?? 'No file selected',
  );

  protected readonly canGenerate = computed(
    () => this.selectedFile() !== null && this.jobDescriptionText().trim().length > 0,
  );

  protected onFileSelected(event: Event): void {
    const input = event.target;
    if (!(input instanceof HTMLInputElement)) {
      return;
    }

    const files = input.files;
    const selectedFile =
      files == null ? null : typeof files.item === 'function' ? files.item(0) : (files[0] ?? null);

    this.selectedFile.set(selectedFile);
  }

  protected onGenerate(): void {
    if (!this.canGenerate()) {
      this.jobDescription.markAsTouched();
      return;
    }

    const resume = this.selectedFile();
    if (!resume) {
      return;
    }

    this.activeStreamSubscription?.unsubscribe();
    this.generatedText.set('');
    this.errorMessage.set('');
    this.isGenerating.set(true);

    this.activeStreamSubscription = this.coverLetterApi
      .generateCoverLetterStream(resume, this.jobDescription.value)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (chunk) => {
          this.generatedText.update((currentText) => currentText + chunk.text);
        },
        error: (error: unknown) => {
          const message =
            error instanceof Error ? error.message : 'Failed to generate cover letter';
          this.errorMessage.set(message);
          this.isGenerating.set(false);
        },
        complete: () => {
          this.isGenerating.set(false);
          this.activeStreamSubscription = null;
        },
      });
  }
}
