import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { ApiService } from '../core/api.service';
import { ReconciliationExceptionsComponent } from './reconciliation-exceptions.component';

describe('ReconciliationExceptionsComponent', () => {
  let fixture: ComponentFixture<ReconciliationExceptionsComponent>;

  it('shows an empty state only when the API successfully returns no exceptions', async () => {
    await TestBed.configureTestingModule({
      imports: [ReconciliationExceptionsComponent],
      providers: [{ provide: ApiService, useValue: { reconciliationExceptions: () => of([]) } }]
    }).compileComponents();

    fixture = TestBed.createComponent(ReconciliationExceptionsComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('No reconciliation exceptions found.');
    expect(fixture.nativeElement.querySelector('[role="alert"]')).toBeNull();
  });

  it('surfaces API failures instead of presenting them as an empty reconciliation result', async () => {
    await TestBed.configureTestingModule({
      imports: [ReconciliationExceptionsComponent],
      providers: [{ provide: ApiService, useValue: {
        reconciliationExceptions: () => throwError(() => new Error('API offline'))
      } }]
    }).compileComponents();

    fixture = TestBed.createComponent(ReconciliationExceptionsComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain('API offline');
    expect(fixture.nativeElement.textContent).toContain('Exception data could not be loaded');
  });
});
