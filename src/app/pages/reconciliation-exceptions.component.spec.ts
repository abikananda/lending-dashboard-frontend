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


  it('highlights ambiguous loan identity as a critical exception', async () => {
    await TestBed.configureTestingModule({
      imports: [ReconciliationExceptionsComponent],
      providers: [{ provide: ApiService, useValue: { reconciliationExceptions: () => of([{
        rowNumber: 4, schemeId: 'DUP-1', loanId: 'LOAN-1', borrowerName: 'Borrower',
        status: 'AMBIGUOUS_IDENTITY', details: 'Duplicate scheme identity',
        sourceInvestedAmount: 250, ledgerInvestedAmount: 250,
        sourceReceivedAmount: 0, ledgerReceivedAmount: 0
      }]) } }]
    }).compileComponents();

    const fixture = TestBed.createComponent(ReconciliationExceptionsComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Automatic matching is intentionally disabled');
    expect(fixture.nativeElement.querySelector('td span.critical')?.textContent).toContain('AMBIGUOUS_IDENTITY');
  });
