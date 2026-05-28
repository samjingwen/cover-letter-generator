import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, Subject } from 'rxjs';
import { Mock, vi } from 'vitest';
import { CoverLetterApi } from '../../services/cover-letter-api';

import { CoverLetterGenerator } from './cover-letter-generator';

describe('CoverLetterGenerator', () => {
  let component: CoverLetterGenerator;
  let fixture: ComponentFixture<CoverLetterGenerator>;
  let coverLetterApi: { generateCoverLetterStream: Mock };

  beforeEach(async () => {
    coverLetterApi = {
      generateCoverLetterStream: vi.fn(),
    };
    coverLetterApi.generateCoverLetterStream.mockReturnValue(of(''));

    await TestBed.configureTestingModule({
      imports: [CoverLetterGenerator],
      providers: [{ provide: CoverLetterApi, useValue: coverLetterApi }],
    }).compileComponents();

    fixture = TestBed.createComponent(CoverLetterGenerator);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should render file input, job description textarea, and generate button', () => {
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;

    expect(host.querySelector('input[type="file"]')).toBeTruthy();
    expect(host.querySelector('textarea#job-description')).toBeTruthy();
    expect(host.querySelector('button[type="submit"]')?.textContent).toContain('Generate cover letter');
  });

  it('should disable generate button until file and job description are provided', () => {
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    const button = host.querySelector('button[type="submit"]') as HTMLButtonElement;
    const textarea = host.querySelector('textarea#job-description') as HTMLTextAreaElement;
    const fileInput = host.querySelector('input[type="file"]') as HTMLInputElement;

    expect(button.disabled).toBe(true);

    textarea.value = 'Senior frontend role with Angular and accessibility focus.';
    textarea.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(button.disabled).toBe(true);

    const file = new File(['resume-content'], 'resume.pdf', { type: 'application/pdf' });
    Object.defineProperty(fileInput, 'files', { value: [file] });
    fileInput.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    expect(button.disabled).toBe(false);
  });

  it('should append generated text while streaming', () => {
    const stream = new Subject<string>();
    coverLetterApi.generateCoverLetterStream.mockReturnValue(stream.asObservable());

    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    const textarea = host.querySelector('textarea#job-description') as HTMLTextAreaElement;
    const fileInput = host.querySelector('input[type="file"]') as HTMLInputElement;
    const button = host.querySelector('button[type="submit"]') as HTMLButtonElement;

    textarea.value = 'Frontend engineer role';
    textarea.dispatchEvent(new Event('input'));

    const file = new File(['resume-content'], 'resume.pdf', { type: 'application/pdf' });
    Object.defineProperty(fileInput, 'files', { value: [file] });
    fileInput.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    expect(button.disabled).toBe(false);
    button.click();
    stream.next('Hello ');
    stream.next('world');
    fixture.detectChanges();

    const output = host.querySelector('.generated-output') as HTMLElement;
    expect(output.textContent).toContain('Hello world');
  });
});
