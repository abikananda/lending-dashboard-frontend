import { AsyncPipe, CurrencyPipe, DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, of } from 'rxjs';
import { ApiService, RepaymentSnapshot } from '../core/api.service';

@Component({
  standalone:true,
  changeDetection:ChangeDetectionStrategy.OnPush,
  imports:[AsyncPipe,CurrencyPipe,DatePipe,RouterLink],
  template:`
    <a routerLink="/dashboard">← Back to portfolio</a><h1>Loan repayment history</h1><p>Imported cumulative repayment snapshots for loan <strong>{{loanId}}</strong>. These are report snapshots, not individual EMI transaction records.</p>
    @if(snapshots$|async;as rows){<section class="panel"><table><thead><tr><th>Report imported</th><th>Import batch</th><th>Source row</th><th>Cumulative received</th><th>Principal received</th><th>Interest received</th><th>Status</th></tr></thead><tbody>
    @for(row of rows;track row.importBatchId+'-'+row.sourceRowNumber){<tr><td>{{row.importedAt?(row.importedAt|date:'medium':'+0530':'en-IN')+' IST':'—'}}</td><td>{{row.importBatchId}}</td><td>{{row.sourceRowNumber}}</td><td>{{row.cumulativeReceived|currency:'INR':'symbol':'1.2-2'}}</td><td>{{row.reportedPrincipalReceived|currency:'INR':'symbol':'1.2-2'}}</td><td>{{row.reportedInterestReceived|currency:'INR':'symbol':'1.2-2'}}</td><td>{{row.processingStatus}}</td></tr>}
    @empty{<tr><td colspan="7">No historical imported snapshots are available for this loan.</td></tr>}
    </tbody></table></section>} @else {<p>Loading repayment snapshots…</p>}
  `,
  styles:[`h1{margin:14px 0 5px}.panel{background:white;border:1px solid #e2e8f0;border-radius:12px;padding:16px;overflow:auto}table{width:100%;border-collapse:collapse;min-width:850px}td,th{text-align:left;padding:11px;border-bottom:1px solid #e2e8f0;font-size:12px}th{color:#64748b}`]
})
export class LoanRepaymentHistoryComponent {
  private readonly api=inject(ApiService);
  readonly loanId=inject(ActivatedRoute).snapshot.paramMap.get('loanId')??'';
  readonly snapshots$=this.api.repaymentHistory(this.loanId).pipe(catchError(()=>of([] as RepaymentSnapshot[])));
}
