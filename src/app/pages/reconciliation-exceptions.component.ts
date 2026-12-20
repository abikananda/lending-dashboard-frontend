import { AsyncPipe, CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { catchError, of } from 'rxjs';
import { ApiService, InvestmentReconciliationRow } from '../core/api.service';

@Component({
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AsyncPipe, CurrencyPipe],
  template: `
    <header><div><small>FINANCIAL CONTROL</small><h1>Reconciliation exceptions</h1><p>Rows that need investigation before the imported report can be considered reconciled.</p></div><button (click)="refresh()">Refresh</button></header>
    @if(rows$ | async; as rows){
      <section class="summary"><strong>{{rows.length}}</strong><span>Open exceptions in the latest loan-report import</span></section>
      @if(loadError){<p class="error" role="alert">{{loadError}}</p>}
      @if(hasAmbiguousIdentity(rows)){<p class="error" role="alert">Some rows have duplicate loan IDs or ambiguous legacy scheme IDs. Automatic matching is intentionally disabled; resolve the loan identity manually before treating this batch as reconciled.</p>}
      <div class="panel"><div class="table-wrap"><table><thead><tr><th>Row</th><th>Loan / Scheme</th><th>Borrower</th><th>Exception</th><th>Source received</th><th>Ledger received</th><th>Details</th></tr></thead><tbody>
      @for(row of rows;track $index){<tr><td>{{row.rowNumber??'—'}}</td><td><b>{{row.loanId||'—'}}</b><small>{{row.schemeId||'—'}}</small></td><td>{{row.borrowerName||'—'}}</td><td><span [class.critical]="row.status==='AMBIGUOUS_IDENTITY'">{{row.status}}</span></td><td>{{row.sourceReceivedAmount|currency:'INR':'symbol':'1.2-2'}}</td><td>{{row.ledgerReceivedAmount|currency:'INR':'symbol':'1.2-2'}}</td><td>{{row.details}}</td></tr>}
      @empty{<tr><td colspan="7" class="empty">{{loadError ? 'Exception data could not be loaded. Refresh after the API is available.' : 'No reconciliation exceptions found.'}}</td></tr>}
      </tbody></table></div></div>
    } @else {<p>Loading exceptions…</p>}
  `,
  styles:[`header{display:flex;justify-content:space-between;align-items:center;margin-bottom:20px}small{color:#64748b;letter-spacing:1px;font-weight:700}h1{margin:5px 0}p{color:#64748b}button{padding:9px 14px;border:0;border-radius:8px;background:#1d4ed8;color:white}.summary,.panel{background:white;border:1px solid #e2e8f0;border-radius:14px;padding:18px;margin-bottom:16px}.summary{display:flex;gap:12px;align-items:center}.summary strong{font-size:26px}.table-wrap{overflow:auto}table{width:100%;border-collapse:collapse;min-width:850px}th,td{text-align:left;padding:12px;border-bottom:1px solid #e2e8f0;font-size:12px}th{color:#64748b;text-transform:uppercase;font-size:10px}td small{display:block}.empty{text-align:center;padding:28px;color:#64748b}td span.critical{display:inline-block;padding:5px 8px;border-radius:6px;background:#fee2e2;color:#991b1b;font-weight:800}.error{color:#b91c1c;background:#fef2f2;border:1px solid #fecaca;border-radius:8px;padding:10px 12px}`]
})
export class ReconciliationExceptionsComponent {
  private readonly api=inject(ApiService);
  loadError: string | null = null;
  rows$=this.loadRows();

  private loadRows() {
    this.loadError = null;
    return this.api.reconciliationExceptions().pipe(catchError((error: unknown) => {
      this.loadError = error instanceof Error
        ? error.message
        : 'Unable to load reconciliation exceptions. Check the backend connection and try again.';
      return of([] as InvestmentReconciliationRow[]);
    }));
  }

  hasAmbiguousIdentity(rows: InvestmentReconciliationRow[]): boolean {
    return rows.some(row => row.status === 'AMBIGUOUS_IDENTITY');
  }

  refresh(){this.rows$=this.loadRows();}
}
