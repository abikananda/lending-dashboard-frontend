import { AsyncPipe, DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { ApiService, ImportBatch, ImportRow } from '../core/api.service';

@Component({
  standalone:true,
  changeDetection:ChangeDetectionStrategy.OnPush,
  imports:[AsyncPipe,DatePipe,RouterLink],
  template:`
    <a routerLink="/upload">← Back to import history</a>
    @if(vm$|async;as vm){
      <h1>Import batch #{{vm.batch.id}}</h1><p>{{vm.batch.originalFileName}}</p>
      <section class="metrics"><article><small>Status</small><strong>{{vm.batch.status}}</strong></article><article><small>Total rows</small><strong>{{vm.batch.totalRows}}</strong></article><article><small>Inserted / updated</small><strong>{{vm.batch.insertedRows}} / {{vm.batch.updatedRows}}</strong></article><article><small>Invalid / failed</small><strong>{{vm.batch.invalidRows}} / {{vm.batch.failedRows}}</strong></article></section>
      <section class="panel"><p>Started: {{vm.batch.startedAt?(vm.batch.startedAt|date:'medium':'+0530':'en-IN')+' IST':'—'}} · Completed: {{vm.batch.completedAt?(vm.batch.completedAt|date:'medium':'+0530':'en-IN')+' IST':'—'}}</p>@if(vm.batch.errorMessage){<p class="error">{{vm.batch.errorMessage}}</p>}
      <div class="table-wrap"><table><thead><tr><th>Source row</th><th>Loan ID</th><th>Scheme ID</th><th>Borrower</th><th>Invested</th><th>Received</th><th>Validation</th><th>Processing</th><th>Errors</th></tr></thead><tbody>
      @for(row of vm.rows;track row.id){<tr><td>{{row.rowNumber}}</td><td>{{row.loanId}}</td><td>{{row.schemeId}}</td><td>{{row.borrowerName}}</td><td>{{row.investedAmount??'—'}}</td><td>{{row.amountReceived??'—'}}</td><td>{{row.validationStatus}}</td><td>{{row.processingStatus}}</td><td>{{row.validationErrors}}</td></tr>}
      @empty{<tr><td colspan="9">No staged rows for this batch.</td></tr>}
      </tbody></table></div></section>
    } @else {<p>Loading import batch…</p>}
  `,
  styles:[`h1{margin:12px 0 4px}.metrics{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin:18px 0}.metrics article,.panel{background:white;border:1px solid #e2e8f0;border-radius:12px;padding:16px}.metrics small{display:block;color:#64748b}.metrics strong{font-size:20px}.table-wrap{overflow:auto}table{width:100%;border-collapse:collapse;min-width:1000px}td,th{text-align:left;padding:10px;border-bottom:1px solid #e2e8f0;font-size:11px}th{color:#64748b}.error{color:#b91c1c}@media(max-width:700px){.metrics{grid-template-columns:repeat(2,1fr)}}`]
})
export class ImportBatchDetailsComponent {
  private readonly api=inject(ApiService);
  private readonly id=Number(inject(ActivatedRoute).snapshot.paramMap.get('id'));
  readonly vm$=forkJoin({batch:this.api.importDetails(this.id),rows:this.api.importRows(this.id)}).pipe(catchError(()=>of({batch:{id:this.id,originalFileName:'Unavailable',status:'ERROR',totalRows:0,insertedRows:0,updatedRows:0,invalidRows:0,failedRows:0,startedAt:null,completedAt:null,errorMessage:'Unable to load batch details'} as ImportBatch,rows:[] as ImportRow[]})));
}
