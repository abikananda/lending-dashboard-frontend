import { AsyncPipe, CurrencyPipe, DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { BehaviorSubject, catchError, forkJoin, map, of, shareReplay, switchMap } from 'rxjs';
import { ApiService, BusinessDay, InvestmentReconciliationReport, RecoveryReport } from '../core/api.service';

interface ReportsView {
  reconciliation: InvestmentReconciliationReport | null;
  recovery: RecoveryReport | null;
  businessDay: BusinessDay | null;
  error: string | null;
}

@Component({
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AsyncPipe, CurrencyPipe, DatePipe],
  template: `
    @if (vm$ | async; as vm) {
      <header class="head">
        <div><span class="eyebrow">FINANCIAL RELIABILITY</span><h1>Financial reports</h1><p>Compare imported investment data with the loan ledger and track principal recovery.</p></div>
        <button type="button" (click)="refresh()">Refresh reports</button>
      </header>

      @if (vm.error) { <p class="error">{{vm.error}}</p> }
      @if (vm.businessDay; as day) { <p class="file">India reporting date: {{day.reportingDate}} · {{day.timeZone}}</p> }

      <section class="panel">
        <div class="panel-head"><div><span class="tag">IMPORT CONTROL</span><h2>Investment reconciliation</h2><p>Latest loan-report import versus calculated loan ledger.</p></div>
          @if(vm.reconciliation; as r){<span class="batch">Batch #{{r.batchId}} · {{r.importStatus}}</span>}
        </div>
        @if(vm.reconciliation; as r){
          <div class="metrics">
            <article><small>Matched rows</small><strong>{{r.matchedRows}}</strong></article>
            <article class="warning"><small>Mismatched rows</small><strong>{{r.mismatchedRows}}</strong></article>
            <article><small>Unprocessed rows</small><strong>{{r.unprocessedRows}}</strong></article>
            <article><small>Ledger-only rows</small><strong>{{r.ledgerOnlyRows}}</strong></article>
          </div>
          <div class="amounts">
            <div><small>Source invested</small><strong>{{r.sourceInvestedAmount|currency:'INR':'symbol':'1.2-2'}}</strong></div>
            <div><small>Ledger invested</small><strong>{{r.ledgerInvestedAmount|currency:'INR':'symbol':'1.2-2'}}</strong></div>
            <div><small>Difference</small><strong [class.negative]="r.investedAmountDifference!==0">{{r.investedAmountDifference|currency:'INR':'symbol':'1.2-2'}}</strong></div>
          </div>
          <p class="file">{{r.fileName||'No file name'}}, imported {{r.importedAt?(r.importedAt|date:'medium':'+0530':'en-IN')+' IST':'—'}}</p>
          <div class="table-wrap"><table><thead><tr><th>Row</th><th>Loan / Scheme</th><th>Borrower</th><th>Result</th><th>Source invested</th><th>Ledger invested</th><th>Source received</th><th>Ledger received</th><th>Details</th></tr></thead><tbody>
            @for(row of r.rows; track $index){<tr><td>{{row.rowNumber??'—'}}</td><td><strong>{{row.loanId||'—'}}</strong><small>{{row.schemeId||'—'}}</small></td><td>{{row.borrowerName||'—'}}</td><td><span class="status" [class.good]="row.status==='MATCHED'" [class.bad]="row.status!=='MATCHED'">{{row.status}}</span></td><td>{{row.sourceInvestedAmount|currency:'INR':'symbol':'1.2-2'}}</td><td>{{row.ledgerInvestedAmount|currency:'INR':'symbol':'1.2-2'}}</td><td>{{row.sourceReceivedAmount|currency:'INR':'symbol':'1.2-2'}}</td><td>{{row.ledgerReceivedAmount|currency:'INR':'symbol':'1.2-2'}}</td><td>{{row.details}}</td></tr>}
            @empty {<tr><td colspan="9" class="empty">No loan rows found in the selected import.</td></tr>}
          </tbody></table></div>
        } @else { <p class="empty">No loan-report imports are available yet.</p> }
      </section>

      <section class="panel">
        <div class="panel-head"><div><span class="tag recovery">PORTFOLIO RECOVERY</span><h2>Principal and recovery report</h2><p>Recovered principal, interest and outstanding exposure by loan.</p></div></div>
        @if(vm.recovery; as r){
          <div class="metrics recovery-metrics">
            <article><small>Principal recovered</small><strong>{{r.principalRecovered|currency:'INR':'symbol':'1.2-2'}}</strong></article>
            <article><small>Interest recovered</small><strong>{{r.interestRecovered|currency:'INR':'symbol':'1.2-2'}}</strong></article>
            <article><small>Outstanding principal</small><strong>{{r.outstandingPrincipal|currency:'INR':'symbol':'1.2-2'}}</strong></article>
            <article class="warning"><small>NPA outstanding</small><strong>{{r.npaOutstanding|currency:'INR':'symbol':'1.2-2'}}</strong></article>
            <article class="warning"><small>Probable NPA</small><strong>{{r.probableNpaOutstanding|currency:'INR':'symbol':'1.2-2'}}</strong></article>
          </div>
          <div class="table-wrap"><table><thead><tr><th>Loan / Scheme</th><th>Borrower</th><th>Status</th><th>Invested</th><th>Received</th><th>Principal recovered</th><th>Interest</th><th>Outstanding</th><th>DPD</th></tr></thead><tbody>
            @for(loan of r.loans; track loan.schemeId){<tr><td><strong>{{loan.loanId||'—'}}</strong><small>{{loan.schemeId}}</small></td><td>{{loan.borrowerName||'—'}}</td><td><span class="status" [class.bad]="loan.npa||loan.probableNpa" [class.good]="!loan.npa&&!loan.probableNpa">{{loan.npa?'NPA':loan.probableNpa?'PROBABLE NPA':loan.loanStatus}}</span></td><td>{{loan.investedAmount|currency:'INR':'symbol':'1.2-2'}}</td><td>{{loan.amountReceived|currency:'INR':'symbol':'1.2-2'}}</td><td>{{loan.principalRecovered|currency:'INR':'symbol':'1.2-2'}}</td><td>{{loan.interestRecovered|currency:'INR':'symbol':'1.2-2'}}</td><td>{{loan.outstandingPrincipal|currency:'INR':'symbol':'1.2-2'}}</td><td>{{loan.dpd}}</td></tr>}
            @empty {<tr><td colspan="9" class="empty">No loan recovery records found.</td></tr>}
          </tbody></table></div>
        }
      </section>
    } @else { <p class="loading">Loading financial reports…</p> }
  `,
  styles: [`
    :host{display:block;max-width:1500px;margin:auto;color:#17233d}.head{display:flex;justify-content:space-between;align-items:center;margin-bottom:22px;gap:16px}.eyebrow,.tag{font-size:10px;letter-spacing:1.4px;font-weight:800;color:#4167db}.head h1{font-size:30px;margin:6px 0}.head p,.panel-head p{color:#7b8798;margin:4px 0 0;font-size:13px}.head button{border:0;border-radius:10px;padding:10px 16px;background:#2449b8;color:white;font-weight:700}.panel{background:white;border:1px solid #e7ebf3;border-radius:18px;padding:22px;margin-bottom:18px;box-shadow:0 8px 24px rgba(19,42,86,.05)}.panel-head{display:flex;justify-content:space-between;gap:12px;align-items:flex-start}.panel h2{font-size:19px;margin:6px 0}.batch,.file{font-size:11px;color:#7c8798}.metrics{display:grid;grid-template-columns:repeat(4,minmax(130px,1fr));gap:10px;margin:18px 0}.metrics article{background:#f6f8fc;border-radius:12px;padding:13px;display:grid;gap:6px}.metrics small,.amounts small{font-size:10px;color:#7f8999}.metrics strong{font-size:21px;color:#24375c}.metrics .warning strong{color:#c43d4e}.amounts{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;border-top:1px solid #edf0f5;padding-top:14px}.amounts div{display:grid;gap:5px}.amounts strong{font-size:15px}.negative{color:#c43d4e}.file{margin:12px 0}.table-wrap{overflow:auto;margin-top:12px}table{width:100%;border-collapse:collapse;min-width:900px}th,td{text-align:left;border-bottom:1px solid #edf0f5;padding:11px 9px;font-size:11px;vertical-align:top}th{font-size:9px;text-transform:uppercase;letter-spacing:.6px;color:#7f8999}td{color:#47546a}td strong,td small{display:block}td small{font-size:9px;color:#8c96a6;margin-top:3px}.status{display:inline-block;padding:5px 7px;border-radius:20px;background:#eef1f6;color:#657186;font-size:9px;font-weight:800;white-space:nowrap}.status.good{background:#ddf7ed;color:#087c5c}.status.bad{background:#ffe7e9;color:#bd3445}.empty,.loading{padding:22px;text-align:center;color:#8a94a5}.recovery{color:#0b9b82}.recovery-metrics{grid-template-columns:repeat(5,minmax(130px,1fr))}.error{color:#bd3445;background:#ffe7e9;padding:10px;border-radius:9px}@media(max-width:900px){.metrics,.recovery-metrics{grid-template-columns:repeat(2,minmax(130px,1fr))}.head{align-items:flex-start;flex-direction:column}}@media(max-width:520px){.metrics,.recovery-metrics,.amounts{grid-template-columns:1fr}.panel{padding:15px}}
  `]
})
export class ReportsComponent {
  private readonly api = inject(ApiService);
  private readonly reload$ = new BehaviorSubject<void>(undefined);

  readonly vm$ = this.reload$.pipe(
    switchMap(() => forkJoin({
      reconciliation: this.api.investmentReconciliation(),
      recovery: this.api.recovery(),
      businessDay: this.api.businessDay(),
    }).pipe(
      map(({ reconciliation, recovery, businessDay }) => ({ reconciliation, recovery, businessDay, error: null } as ReportsView)),
      catchError((error: unknown) => of({
        reconciliation: null,
        recovery: null,
        businessDay: null,
        error: error instanceof Error ? error.message : 'Unable to load financial reports',
      } as ReportsView)),
    )),
    shareReplay(1),
  );

  refresh(): void {
    this.reload$.next();
  }
}
