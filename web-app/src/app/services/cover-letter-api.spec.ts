import { TestBed } from '@angular/core/testing';

import { CoverLetterApi } from './cover-letter-api';

describe('CoverLetterApi', () => {
  let service: CoverLetterApi;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(CoverLetterApi);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
