import { AsyncPipe, CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { catchError, of } from 'rxjs';
import { ApiService, PortfolioTrend } from '../core/api.service';

@Component({
  standalone:true,
  changeDetection:ChangeDetectionStrategy.OnPush,
  imports:[AsyncPipe,CurrencyPipe],
  template:`
    <header><div><small>PORTFOLIO ANALYTICS</small><h1>Portfolio trend analysis</h1><p>Monthly investment and recovery totals grouped by investment date (India time zone).</p></div><select #window (change)="load(Number(window.value))"><option value="12">12 months</option><option value="24">24 months</option><option value="36">36 months</option><option value="60">60 months</option></select></header>
    @if(trend$|async;as trend){<section class="panel"><p>{{trend.fromMonth}} through {{trend.toMonth}}</p><div class="table-wrap"><table><thead><tr><th>Month</th><th>Loans</th><th>Invested</th><th>Received</th><th>Outstanding</th><th>NPA outstanding</th></tr></thead><tbody>
    @for(month of trend.months;track month.month){<tr><td>{{month.month}}</td><td>{{month.loanCount}}</td><td>{{month.investedAmount|currency:'INR':'symbol':'1.0-0'}}</td><td>{{month.receivedAmount|currency:'INR':'symbol':'1.0-0'}}</td><td>{{month.outstandingPrincipal|currency:'INR':'symbol':'1.0-0'}}</td><td>{{month.npaOutstanding|currency:'INR':'symbol':'1.0-0'}}</td></tr>}
    </tbody></table></div></section>} @else {<p>Loading portfolio trends…</p>}
  `,
  styles:[`header{display:flex;justify-content:space-between;align-items:center;gap:12px}small{color:#64748b;font-weight:700;letter-spacing:1px}h1{margin:5px 0}p{color:#64748b}.panel{background:white;border:1px solid #e2e8f0;border-radius:12px;padding:18px;margin-top:18px}.table-wrap{overflow:auto}table{width:100%;border-collapse:collapse;min-width:700px}td,th{text-align:left;padding:12px;border-bottom:1px solid #e2e8f0;font-size:12px}th{color:#64748b}`]
})
export class PortfolioTrendComponent {
  private readonly api=inject(ApiService);
  trend$=this.api.portfolioTrend(12).pipe(catchError(()=>of({fromMonth:'',toMonth:'',months:[]} as PortfolioTrend)));
  load(months:number){this.trend$=this.api.portfolioTrend(months).pipe(catchError(()=>of({fromMonth:'',toMonth:'',months:[]} as PortfolioTrend)));}
  Number(value:string){return Number(value);}
}
