import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { CoverLetterApi } from '../../services/cover-letter-api';

type GeneratorForm = FormGroup<{
  jobDescription: FormControl<string>;
}>;

@Component({
  selector: 'app-cover-letter-generator',
  imports: [ReactiveFormsModule],
  templateUrl: './cover-letter-generator.html',
  styleUrl: './cover-letter-generator.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CoverLetterGenerator {
  private readonly coverLetterApi = inject(CoverLetterApi);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly form: GeneratorForm = new FormGroup({
    jobDescription: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
  });

  protected get jobDescription(): FormControl<string> {
    return this.form.controls.jobDescription;
  }

  protected readonly selectedFile = signal<File | null>(null);
  protected readonly generatedText = signal('');
  protected readonly errorMessage = signal('');
  protected readonly isGenerating = signal(false);

  private readonly jobDescriptionText = toSignal(this.jobDescription.valueChanges, {
    initialValue: this.jobDescription.value,
  });

  protected readonly selectedFileName = computed(
    () => this.selectedFile()?.name ?? 'No file selected',
  );

  protected readonly canGenerate = computed(() => {
    const hasFile = this.selectedFile() !== null;
    const hasDescription = this.jobDescriptionText().trim().length > 0;
    return hasFile && hasDescription && !this.isGenerating();
  });

  protected onFileSelected(event: Event): void {
    const input = event.target;
    if (!(input instanceof HTMLInputElement)) {
      return;
    }

    const file = input.files?.item(0) ?? null;
    this.selectedFile.set(file);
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

    this.generatedText.set('');
    this.errorMessage.set('');
    this.isGenerating.set(true);

    this.coverLetterApi
      .generateCoverLetterStream(resume, this.jobDescription.value)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isGenerating.set(false)),
      )
      .subscribe({
        next: (chunk) => {
          this.generatedText.update((currentText) => currentText + chunk);
        },
        error: (error: unknown) => {
          const message =
            error instanceof Error ? error.message : 'Failed to generate cover letter';
          this.errorMessage.set(message);
        },
      });
  }
}
