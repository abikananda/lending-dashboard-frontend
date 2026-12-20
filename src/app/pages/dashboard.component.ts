import { AsyncPipe, CurrencyPipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { NgxChartsModule, ScaleType } from '@swimlane/ngx-charts';
import { BehaviorSubject, catchError, combineLatest, map, of, shareReplay, switchMap } from 'rxjs';
import { ApiService, Loan, Summary } from '../core/api.service';

interface Metric { label:string; value:number; icon:string; tone:string; money?:boolean; suffix?:string; percentage?:number; note:string; }
interface LoanTableView { filtered:Loan[]; page:Loan[]; totalPages:number; start:number; end:number; }

@Component({
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AsyncPipe, CurrencyPipe, DecimalPipe, FormsModule, NgxChartsModule, RouterLink],
  template: `
    @if(vm$|async; as vm){
      <header class="page-head">
        <div><span class="eyebrow">WELCOME, {{vm.profile.username}}</span><h1>Portfolio Overview</h1><p>Performance, repayments and risk—all in one view.</p></div>
        <div class="head-actions"><div class="health-pill" [class.needs-attention]="vm.healthLabel==='Needs attention'" [class.critical]="vm.healthLabel==='Critical'"><span></span><div><small>Portfolio health</small><strong>{{vm.healthLabel}}</strong></div></div></div>
      </header>

      <section class="metrics">
        @for(m of vm.metrics;track m.label){
          <article class="metric-card" [class]="'metric-card '+m.tone">
            <div class="metric-top"><span class="metric-icon"><svg viewBox="0 0 24 24" aria-hidden="true">
              @switch(m.icon){
                @case('capital'){<rect x="3" y="6" width="18" height="14" rx="3"></rect><path d="M7 6V4h10v2M7 13h10M12 10v6"></path>}
                @case('growth'){<path d="M4 18 10 12l4 3 6-8M15 7h5v5"></path><path d="M4 21h16"></path>}
                @case('active'){<circle cx="9" cy="8" r="3"></circle><path d="M3 20c0-4 2-6 6-6s6 2 6 6M16 9h5M18.5 6.5v5"></path>}
                @case('available'){<path d="M3 7h18v13H3zM3 10h18"></path><circle cx="17" cy="15" r="1.5"></circle><path d="M7 4h10"></path>}
                @case('risk'){<path d="m12 3 10 18H2L12 3Z"></path><path d="M12 9v5M12 18h.01"></path>}
                @case('risk-money'){<path d="M12 3 4 6v6c0 5 3.4 8 8 9 4.6-1 8-4 8-9V6l-8-3Z"></path><path d="M9 9h6M12 7v10M9 15h6"></path>}
                @case('warning'){<circle cx="12" cy="12" r="9"></circle><path d="M12 7v6l4 2M19 5l2 2"></path>}
                @case('warning-money'){<circle cx="12" cy="12" r="9"></circle><path d="M9 9h6M12 7v10M9 15h6"></path>}
                @case('lent'){<path d="M4 8h11M11 4l4 4-4 4M20 16H9M13 12l-4 4 4 4"></path>}
                @case('received'){<path d="M12 3v13M7 11l5 5 5-5M4 21h16"></path>}
                @case('outstanding'){<path d="M7 3h10M7 21h10M8 3c0 5 1 6 4 9-3 3-4 4-4 9M16 3c0 5-1 6-4 9 3 3 4 4 4 9"></path>}
                @case('closed'){<circle cx="12" cy="12" r="9"></circle><path d="m8 12 3 3 5-6"></path>}
              }
            </svg></span><span class="trend">{{m.note}}</span></div>
            <span class="metric-label">{{m.label}}</span>
            <strong>{{m.money?(m.value|currency:'INR':'symbol':'1.0-0'):m.value}}{{m.suffix||''}}@if(m.percentage!==undefined){<small class="metric-percentage"> ({{m.percentage|number:'1.0-2'}}%)</small>}</strong>
            <div class="metric-line"><i></i></div>
          </article>
        }
      </section>

      <section class="pfmp-metrics">
        <article class="loss"><span>Principal loss</span><strong>{{vm.summary.principalLoss|currency:'INR':'symbol':'1.0-0'}}</strong><small>{{vm.summary.principalLossPercentage|number:'1.1-2'}}% of principal</small></article>
        <article><span>Added to wallet</span><strong>{{vm.summary.walletAdded|currency:'INR':'symbol':'1.0-0'}}</strong><small>Imported wallet credits</small></article>
        <article><span>Withdrawn</span><strong>{{vm.summary.walletWithdrawn|currency:'INR':'symbol':'1.0-0'}}</strong><small>Platform withdrawals</small></article>
        <article><span>Received in bank</span><strong>{{vm.summary.bankReceived|currency:'INR':'symbol':'1.0-0'}}</strong><small>Imported bank credits</small></article>
      </section>

      <section class="charts-grid">
        <article class="panel status-panel">
          <div class="panel-head"><div><span class="section-tag purple">DISTRIBUTION</span><h3>Loan status</h3></div><span class="total-badge">{{vm.totalLoans}} loans</span></div>
          <div class="donut-wrap">
            <ngx-charts-pie-chart [results]="vm.loanStatus" [scheme]="statusScheme" [doughnut]="true" [arcWidth]="0.28" [legend]="false" [labels]="false" [animations]="true"></ngx-charts-pie-chart>
            <div class="donut-center"><strong>{{vm.activeRate|number:'1.0-0'}}%</strong><small>active</small></div>
          </div>
          <div class="legend-row">@for(item of vm.loanStatus;track item.name){<div><i [style.background]="statusColor(item.name)"></i><span>{{item.name}}</span><strong>{{item.value}}</strong></div>}</div>
        </article>

        <article class="panel amount-panel">
          <div class="panel-head"><div><span class="section-tag blue">CAPITAL POSITION</span><h3>Investment by status</h3></div></div>
          <div class="chart-area bar-chart"><ngx-charts-bar-vertical [results]="vm.amountStatus" [scheme]="amountScheme" [gradient]="true" [xAxis]="true" [yAxis]="true" [showXAxisLabel]="false" [showYAxisLabel]="false" [roundEdges]="true" [animations]="true"></ngx-charts-bar-vertical></div>
        </article>

        <article class="panel repayment-panel">
          <div class="panel-head"><div><span class="section-tag amber">CASH RECOVERY</span><h3>Repayment progress</h3></div></div>
          <div class="progress-hero"><div class="progress-ring" [style.--progress]="vm.repaymentRate+'%'" ><div><strong>{{vm.repaymentRate|number:'1.0-0'}}%</strong><small>received</small></div></div></div>
          <div class="cash-row"><div><span>Received</span><strong>{{vm.summary.totalAmountReceived|currency:'INR':'symbol':'1.0-0'}}</strong></div><div><span>Outstanding</span><strong>{{vm.summary.outstandingPrincipal|currency:'INR':'symbol':'1.0-0'}}</strong></div></div>
        </article>

        <article class="panel wide trend-panel">
          <div class="panel-head"><div><span class="section-tag teal">12-MONTH ACTIVITY</span><h3>Monthly lending trend</h3></div><div class="mini-legend"><span><i class="total"></i>Total</span><span><i class="active"></i>Active</span><span><i class="closed"></i>Closed</span></div></div>
          <div class="chart-area line-chart"><ngx-charts-line-chart [results]="vm.monthlyTrend" [scheme]="trendScheme" [legend]="false" [xAxis]="true" [yAxis]="true" [autoScale]="true" [timeline]="false" [animations]="true" [roundDomains]="true"></ngx-charts-line-chart></div>
        </article>

        <article class="panel wide trend-panel">
          <div class="panel-head"><div><span class="section-tag blue">CAPITAL DEPLOYMENT</span><h3>{{trendWindow==='MONTHLY'?'Monthly':'Last 60 days'}} investment amounts</h3></div><div class="loan-filters"><button [class.selected]="trendWindow==='MONTHLY'" (click)="trendWindow='MONTHLY'">MONTHLY</button><button [class.selected]="trendWindow==='DAILY'" (click)="trendWindow='DAILY'">DAILY</button></div></div>
          <div class="chart-area line-chart"><ngx-charts-line-chart [results]="investmentTrend(vm.loans)" [scheme]="trendScheme" [legend]="true" [xAxis]="true" [yAxis]="true" [autoScale]="true" [animations]="true"></ngx-charts-line-chart></div>
        </article>

      </section>

      <article class="panel loans-panel">
        <div class="panel-head"><div><span class="section-tag red">LATEST ACTIVITY</span><h3>Recent loans</h3><p class="table-note">All loans across all investment dates</p></div><div class="loan-filters">@for(filter of ['ACTIVE','ALL','CLOSED','NPA'];track filter){<button [class.selected]="loanFilter===filter" (click)="setLoanFilter(filter)">{{filter}}</button>}</div></div>
        <div class="table-tools"><input type="search" [(ngModel)]="loanSearch" (ngModelChange)="loanPage=1" placeholder="Search loan ID, borrower or status"><label>Rows <select [(ngModel)]="loanPageSize" (ngModelChange)="loanPage=1"><option [ngValue]="10">10</option><option [ngValue]="20">20</option><option [ngValue]="50">50</option></select></label></div>
        <div class="table-responsive"><table class="table"><thead><tr><th><button (click)="sortLoans('loanId')">Loan {{sortMark('loanId')}}</button></th><th><button (click)="sortLoans('investmentDate')">Investment date {{sortMark('investmentDate')}}</button></th><th><button (click)="sortLoans('investedAmount')">Invested {{sortMark('investedAmount')}}</button></th><th><button (click)="sortLoans('amountReceived')">Received {{sortMark('amountReceived')}}</button></th><th><button (click)="sortLoans('calculatedInterestReceived')">Interest {{sortMark('calculatedInterestReceived')}}</button></th><th><button (click)="sortLoans('returnPercentage')">Return {{sortMark('returnPercentage')}}</button></th><th><button (click)="sortLoans('outstandingPrincipal')">Outstanding {{sortMark('outstandingPrincipal')}}</button></th><th><button (click)="sortLoans('tenureMonths')">Tenure {{sortMark('tenureMonths')}}</button></th><th><button (click)="sortLoans('dpd')">DPD {{sortMark('dpd')}}</button></th><th><button (click)="sortLoans('loanStatus')">Status {{sortMark('loanStatus')}}</button></th></tr></thead><tbody>
          @for(l of recentLoans(vm.loans);track l.schemeId){<tr [title]="l.comments||''"><td><div class="borrower"><span>{{initials(l.borrowerName||l.loanId)}}</span><div><strong>{{l.borrowerName||l.loanId||'Unknown loan'}}</strong>@if(l.loanId){<a [routerLink]="['/loans',l.loanId,'repayments']">Repayment history</a>}<small>{{l.schemeId}}</small></div></div></td><td>{{l.investmentDate}}</td><td>{{l.investedAmount|currency:'INR':'symbol':'1.0-0'}}</td><td class="positive">{{l.amountReceived|currency:'INR':'symbol':'1.0-0'}}</td><td class="interest">{{l.calculatedInterestReceived|currency:'INR':'symbol':'1.0-0'}}</td><td>{{l.returnPercentage|number:'1.1-2'}}%</td><td>{{l.outstandingPrincipal|currency:'INR':'symbol':'1.0-0'}}</td><td>{{l.tenureMonths}} mo</td><td><span class="dpd" [class.risk]="l.dpd>7">{{l.dpd}}</span></td><td><span class="status" [class.active]="l.loanStatus==='ACTIVE'" [class.npa]="l.npa">{{l.npa?'NPA':l.loanStatus}}</span></td></tr>}
          @empty{<tr><td colspan="10"><div class="empty"><span>◫</span><strong>No {{loanFilter.toLowerCase()}} loans found</strong><p>Choose another filter or upload a lending report.</p></div></td></tr>}
        </tbody></table></div><div class="pagination"><span>{{pageStart(vm.loans)}}–{{pageEnd(vm.loans)}} of {{filteredRecentLoans(vm.loans).length}}</span><div><button [disabled]="loanPage===1" (click)="loanPage=loanPage-1">Previous</button><strong>Page {{loanPage}} of {{totalLoanPages(vm.loans)}}</strong><button [disabled]="loanPage>=totalLoanPages(vm.loans)" (click)="loanPage=loanPage+1">Next</button></div></div>
      </article>
    } @else { <div class="loading"><span></span><p>Preparing your portfolio…</p></div> }
  `,
  styles: [`
    :host{display:block;max-width:1500px;margin:auto}.page-head{display:flex;justify-content:space-between;align-items:center;margin-bottom:26px}.eyebrow{font-size:10px;letter-spacing:1.8px;font-weight:850;color:#4968e8}.page-head h1{font-size:32px;letter-spacing:-1.2px;margin:7px 0 4px;color:#0c1938}.page-head p{margin:0;color:#748096}.health-pill{display:flex;gap:11px;align-items:center;background:#fff;padding:11px 17px;border-radius:14px;box-shadow:0 8px 30px rgba(26,45,85,.08)}.health-pill>span{width:10px;height:10px;border-radius:50%;background:#20bf8f;box-shadow:0 0 0 5px #d9f8ee}.health-pill div{display:grid}.health-pill small{color:#8a94a7;font-size:10px}.health-pill strong{font-size:13px;color:#17314d}.metrics{display:grid;grid-template-columns:repeat(6,minmax(150px,1fr));gap:14px;margin-bottom:18px}.metric-card{min-height:145px;border-radius:19px;padding:18px;position:relative;overflow:hidden;color:#fff;box-shadow:0 15px 32px rgba(38,63,120,.12)}.metric-card:after{content:'';position:absolute;width:100px;height:100px;border:18px solid rgba(255,255,255,.09);border-radius:50%;right:-38px;bottom:-44px}.metric-top{display:flex;justify-content:space-between;align-items:center;margin-bottom:16px}.metric-icon{width:34px;height:34px;border-radius:10px;display:grid;place-items:center;background:rgba(255,255,255,.18);font-size:16px}.trend{font-size:9px;background:rgba(255,255,255,.14);border-radius:20px;padding:4px 7px}.metric-label{display:block;font-size:11px;opacity:.8;margin-bottom:5px}.metric-card>strong{display:block;font-size:22px;letter-spacing:-.6px}.metric-line{height:3px;background:rgba(255,255,255,.14);border-radius:4px;margin-top:17px}.metric-line i{display:block;width:68%;height:100%;background:rgba(255,255,255,.7);border-radius:4px}.tone-blue{background:linear-gradient(135deg,#315de3,#6a7ff1)}.tone-teal{background:linear-gradient(135deg,#049b8a,#32c9a8)}.tone-violet{background:linear-gradient(135deg,#6d3fd6,#a86fe7)}.tone-cyan{background:linear-gradient(135deg,#087fa9,#25b9d4)}.tone-amber{background:linear-gradient(135deg,#df8d13,#f5b940)}.tone-red{background:linear-gradient(135deg,#d94a61,#f0767b)}.charts-grid{display:grid;grid-template-columns:1fr 1.35fr .75fr;gap:18px;margin-bottom:18px}.panel{background:#fff;border:1px solid #e9edf5;border-radius:20px;padding:21px;box-shadow:0 9px 30px rgba(19,42,86,.055);min-width:0}.wide{grid-column:span 2}.panel-head{display:flex;justify-content:space-between;align-items:flex-start}.panel-head h3{font-size:17px;margin:7px 0 0;color:#14213d;letter-spacing:-.3px}.section-tag{font-size:9px;font-weight:850;letter-spacing:1.2px}.purple{color:#8254d6}.blue{color:#3a66dc}.teal{color:#08a48d}.amber{color:#d38716}.red{color:#d84a62}.total-badge{font-size:10px;background:#f3f6fb;color:#6d788a;padding:6px 9px;border-radius:8px}.donut-wrap{height:225px;position:relative}.donut-center{position:absolute;inset:0;display:grid;place-content:center;text-align:center;pointer-events:none}.donut-center strong{font-size:26px;color:#17233e}.donut-center small{color:#8690a2}.legend-row{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.legend-row>div{display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:6px;font-size:10px;color:#7a8597}.legend-row i{width:7px;height:7px;border-radius:50%}.legend-row strong{color:#26334d}.chart-area{height:250px;margin-top:12px}.line-chart{height:290px}.mini-legend{display:flex;gap:13px;color:#7d8798;font-size:10px}.mini-legend span{display:flex;align-items:center;gap:5px}.mini-legend i{width:8px;height:8px;border-radius:50%}.mini-legend .total{background:#4267e8}.mini-legend .active{background:#20b895}.mini-legend .closed{background:#9b6add}.progress-hero{display:grid;place-items:center;height:225px}.progress-ring{--progress:0%;width:150px;height:150px;border-radius:50%;display:grid;place-items:center;background:conic-gradient(#f0a42a var(--progress),#eef1f7 0);position:relative}.progress-ring:after{content:'';position:absolute;inset:13px;border-radius:50%;background:#fff}.progress-ring div{display:grid;text-align:center;z-index:1}.progress-ring strong{font-size:27px;color:#15213b}.progress-ring small{color:#8a94a5}.cash-row{display:grid;grid-template-columns:1fr 1fr;border-top:1px solid #eef1f5;padding-top:15px;gap:12px}.cash-row div{display:grid}.cash-row span{font-size:10px;color:#8a94a4}.cash-row strong{font-size:13px;color:#263551;margin-top:4px}.loans-panel{padding:22px}.table{margin:15px 0 0}.table th{font-size:9px;letter-spacing:.7px;text-transform:uppercase;color:#8c96a7;border-bottom-color:#e9edf4;padding:12px}.table td{font-size:12px;color:#465269;border-bottom-color:#f0f2f6;padding:13px 12px}.borrower{display:flex;align-items:center;gap:9px}.borrower>span{width:31px;height:31px;border-radius:9px;background:#eaf0ff;color:#3a60d3;display:grid;place-items:center;font-weight:800;font-size:10px}.borrower strong{color:#1d2b45;white-space:nowrap}.scheme{font-family:monospace;color:#64708a!important}.positive{color:#079d76!important;font-weight:700}.dpd{display:inline-grid;place-items:center;min-width:25px;height:25px;border-radius:7px;background:#eef8f5;color:#159473;font-weight:750}.dpd.risk{background:#fff0ee;color:#d84a43}.status{font-size:9px;font-weight:850;letter-spacing:.5px;padding:6px 9px;border-radius:20px;background:#eef0f5;color:#687386}.status.active{background:#dff8ef;color:#07835f}.status.npa{background:#ffe5e7;color:#c73345}.empty{text-align:center;padding:35px}.empty span{font-size:32px;color:#9aa6b9}.empty strong{display:block;color:#35435b;margin:8px}.empty p{color:#8b95a5}.loading{height:60vh;display:grid;place-content:center;text-align:center;color:#718096}.loading span{width:34px;height:34px;border:3px solid #dce4f5;border-top-color:#4165e5;border-radius:50%;animation:spin .8s linear infinite;margin:auto}@keyframes spin{to{transform:rotate(360deg)}}:host ::ng-deep .ngx-charts text{fill:#7b8799!important;font-size:10px}:host ::ng-deep .gridline-path{stroke:#edf0f5!important}@media(max-width:1250px){.metrics{grid-template-columns:repeat(3,1fr)}.charts-grid{grid-template-columns:1fr 1fr}.wide{grid-column:span 2}.repayment-panel{grid-column:span 2}}@media(max-width:760px){.page-head{align-items:flex-start}.health-pill{display:none}.metrics{grid-template-columns:repeat(2,1fr)}.charts-grid{grid-template-columns:1fr}.wide,.repayment-panel{grid-column:auto}.mini-legend{display:none}.panel{padding:16px}}@media(max-width:430px){.metrics{grid-template-columns:1fr}.page-head h1{font-size:27px}}
    .head-actions{display:flex;align-items:center;gap:10px}.metrics{grid-template-columns:repeat(4,minmax(180px,1fr))}.metric-percentage{font-size:14px;font-weight:750;opacity:.9}.table-note{margin:5px 0 0;color:#8b95a5;font-size:10px}.loan-filters{display:flex;gap:6px;flex-wrap:wrap}.loan-filters button{border:1px solid #e3e8f1;background:#f7f9fc;color:#718096;border-radius:20px;padding:6px 10px;font-size:9px;font-weight:800;cursor:pointer}.loan-filters button.selected{background:#233d86;border-color:#233d86;color:#fff}.table-tools{display:flex;justify-content:space-between;align-items:center;margin:18px 0 6px;gap:12px}.table-tools input{width:min(360px,100%);border:1px solid #dfe5ef;border-radius:10px;padding:9px 12px;font-size:11px;outline:none}.table-tools input:focus{border-color:#526fe1;box-shadow:0 0 0 3px #e9edff}.table-tools label{font-size:10px;color:#7b8698}.table-tools select{border:1px solid #dfe5ef;border-radius:8px;padding:6px;margin-left:5px}.table th button{border:0;background:transparent;color:inherit;font:inherit;text-transform:inherit;letter-spacing:inherit;padding:0;white-space:nowrap;cursor:pointer}.pagination{display:flex;justify-content:space-between;align-items:center;padding-top:15px;color:#7d8798;font-size:10px}.pagination div{display:flex;align-items:center;gap:10px}.pagination button{border:1px solid #dfe5ef;background:#fff;border-radius:8px;padding:7px 10px;color:#43516b;cursor:pointer}.pagination button:disabled{opacity:.4;cursor:not-allowed}.pagination strong{color:#33425e}.borrower small{display:block;color:#8a94a6;font-family:monospace;font-size:9px;margin-top:2px}.interest{color:#7252c7!important;font-weight:700}@media(max-width:1200px){.metrics{grid-template-columns:repeat(3,minmax(180px,1fr))}}@media(max-width:900px){.metrics{grid-template-columns:repeat(2,minmax(180px,1fr))}}@media(max-width:500px){.metrics{grid-template-columns:1fr}}
    .pfmp-metrics{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:18px}.pfmp-metrics article{display:grid;gap:5px;background:#fff;border:1px solid #e7ebf3;border-radius:15px;padding:15px;box-shadow:0 7px 20px rgba(24,43,82,.045)}.pfmp-metrics span{font-size:10px;color:#7d889b}.pfmp-metrics strong{font-size:18px;color:#183a70}.pfmp-metrics small{font-size:9px;color:#98a1af}.pfmp-metrics .loss strong{color:#d54a58}@media(max-width:1000px){.pfmp-metrics{grid-template-columns:repeat(2,1fr)}}@media(max-width:500px){.pfmp-metrics{grid-template-columns:1fr}.table-tools,.pagination{align-items:flex-start;flex-direction:column}}
    .charts-grid>.wide{grid-column:1/-1}
    .metric-icon svg{width:21px;height:21px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
    .health-pill.needs-attention>span{background:#f0a42a;box-shadow:0 0 0 5px #fff0d2}.health-pill.needs-attention strong{color:#a96208}.health-pill.critical>span{background:#df4055;box-shadow:0 0 0 5px #ffe1e5}.health-pill.critical strong{color:#bd263d}
  `]
})
export class DashboardComponent {
  private readonly api=inject(ApiService);
  private readonly refresh=new BehaviorSubject<void>(undefined);
  loanFilter='ACTIVE';
  trendWindow:'MONTHLY'|'DAILY'='MONTHLY';
  loanSearch=''; loanPage=1; loanPageSize=10; loanSort:keyof Loan='investmentDate'; loanSortDirection:'asc'|'desc'='desc';
  private tableCache?:{loans:Loan[];filter:string;search:string;page:number;pageSize:number;sort:keyof Loan;direction:'asc'|'desc';view:LoanTableView};
  private trendCache?:{loans:Loan[];window:'MONTHLY'|'DAILY';value:{name:string;series:{name:string;value:number}[]}[]};
  readonly statusScheme={name:'status',selectable:true,group:ScaleType.Ordinal,domain:['#27bf91','#9b69dd','#ed5c68']};
  readonly amountScheme={name:'amount',selectable:true,group:ScaleType.Ordinal,domain:['#4167e8','#21b995','#ec5a68']};
  readonly trendScheme={name:'trend',selectable:true,group:ScaleType.Ordinal,domain:['#4267e8','#20b895','#9b6add']};
  readonly vm$=this.refresh.pipe(switchMap(()=>combineLatest({summary:this.api.summary().pipe(catchError(()=>of({investmentPrincipal:0,totalAmountLent:0,totalAmountReceived:0,interestEarned:0,interestPercentage:0,outstandingPrincipal:0,amountAvailableToInvest:0,principalLoss:0,principalLossPercentage:0,walletAdded:0,walletWithdrawn:0,bankReceived:0,activeLoans:0,closedLoans:0,npaLoans:0,npaAmount:0,npaPercentage:0,probableNpaLoans:0,probableNpaAmount:0,probableNpaPercentage:0,portfolioHealth:'Healthy' as const}))),loans:this.api.loans().pipe(catchError(()=>of([] as Loan[]))),profile:this.api.profile().pipe(catchError(()=>of({userId:0,username:'User',email:'',lenderId:null,investmentPrincipal:0})))})),map(({summary,loans,profile})=>({...this.buildView(summary,loans),profile})),shareReplay(1));
  private buildView(summary:Summary,loans:Loan[]){const totalLoans=summary.activeLoans+summary.closedLoans;const activeAmount=this.sum(loans.filter(x=>x.loanStatus==='ACTIVE'),x=>x.outstandingPrincipal);const closedAmount=this.sum(loans.filter(x=>x.loanStatus==='CLOSED'),x=>x.investedAmount);const npaAmount=this.sum(loans.filter(x=>x.npa),x=>x.outstandingPrincipal);const repaymentBase=summary.totalAmountReceived+summary.outstandingPrincipal;const repaymentRate=repaymentBase?summary.totalAmountReceived*100/repaymentBase:0;const activeRate=totalLoans?summary.activeLoans*100/totalLoans:0;const portfolioBase=summary.investmentPrincipal+summary.interestEarned;const portfolioNpaPercentage=portfolioBase>0?summary.npaAmount*100/portfolioBase:0;const healthLabel=portfolioNpaPercentage<10?'Healthy':portfolioNpaPercentage<=15?'Needs attention':'Critical';return{summary,loans,totalLoans,repaymentRate,activeRate,healthLabel,metrics:[{label:'Investment principal',value:summary.investmentPrincipal,money:true,icon:'capital',tone:'tone-blue',note:'YOUR CAPITAL'},{label:'Interest earned',value:summary.interestEarned,money:true,percentage:summary.interestPercentage,icon:'growth',tone:'tone-teal',note:'RETURN ON PRINCIPAL'},{label:'Active loans',value:summary.activeLoans,icon:'active',tone:'tone-cyan',note:`${activeRate.toFixed(0)}% OF TOTAL`},{label:'Available to invest',value:summary.amountAvailableToInvest,money:true,icon:'available',tone:'tone-violet',note:'PRINCIPAL + INTEREST − OUTSTANDING'},{label:'NPA count',value:summary.npaLoans,icon:'risk',tone:'tone-red',note:'REPORT NPA'},{label:'NPA amount',value:summary.npaAmount,money:true,percentage:summary.npaPercentage,icon:'risk-money',tone:'tone-red',note:'OF INVESTMENT PRINCIPAL'},{label:'Probable NPA count',value:summary.probableNpaLoans,icon:'warning',tone:'tone-amber',note:'35-DAY RULE'},{label:'Probable NPA amount',value:summary.probableNpaAmount,money:true,percentage:summary.probableNpaPercentage,icon:'warning-money',tone:'tone-amber',note:'OF INVESTMENT PRINCIPAL'},{label:'Total amount lent',value:summary.totalAmountLent,money:true,icon:'lent',tone:'tone-blue',note:'INCLUDES RE-LENDING'},{label:'Total received',value:summary.totalAmountReceived,money:true,icon:'received',tone:'tone-teal',note:`${repaymentRate.toFixed(0)}% RECOVERED`},{label:'Outstanding',value:summary.outstandingPrincipal,money:true,icon:'outstanding',tone:'tone-violet',note:'RECEIVABLE'},{label:'Closed loans',value:summary.closedLoans,icon:'closed',tone:'tone-amber',note:'COMPLETED'}] as Metric[],loanStatus:[{name:'Active',value:summary.activeLoans},{name:'Closed',value:summary.closedLoans},{name:'NPA',value:summary.npaLoans}],amountStatus:[{name:'Active',value:activeAmount},{name:'Closed',value:closedAmount},{name:'NPA',value:npaAmount}],monthlyTrend:this.monthly(loans)};}
  filteredRecentLoans(loans:Loan[]){return this.loanTableView(loans).filtered;}
  recentLoans(loans:Loan[]){return this.loanTableView(loans).page;}
  totalLoanPages(loans:Loan[]){return this.loanTableView(loans).totalPages;}
  pageStart(loans:Loan[]){return this.loanTableView(loans).start;}
  pageEnd(loans:Loan[]){return this.loanTableView(loans).end;}
  setLoanFilter(filter:string){this.loanFilter=filter;this.loanPage=1;}
  sortLoans(column:keyof Loan){if(this.loanSort===column)this.loanSortDirection=this.loanSortDirection==='asc'?'desc':'asc';else{this.loanSort=column;this.loanSortDirection='asc';}this.loanPage=1;}
  sortMark(column:keyof Loan){return this.loanSort===column?(this.loanSortDirection==='asc'?'▲':'▼'):'';}
  investmentTrend(loans:Loan[]){
    if(this.trendCache?.loans===loans&&this.trendCache.window===this.trendWindow)return this.trendCache.value;
    const daily=this.trendWindow==='DAILY';
    const today=this.istDateParts(new Date());
    const periods=Array.from({length:daily?60:12},(_,i)=>{
      const d=daily
        ?new Date(Date.UTC(today.year,today.month-1,today.day-59+i))
        :new Date(Date.UTC(today.year,today.month-12+i,1));
      const year=d.getUTCFullYear(),month=d.getUTCMonth()+1,day=d.getUTCDate();
      const key=daily?`${year}-${String(month).padStart(2,'0')}-${String(day).padStart(2,'0')}`:`${year}-${String(month).padStart(2,'0')}`;
      const label=new Intl.DateTimeFormat('en-IN',{timeZone:'UTC',...(daily?{day:'2-digit',month:'short'}:{month:'short'})}).format(d);
      return{key,label};
    });
    const totals=new Map(periods.map(period=>[period.key,{total:0,active:0,closed:0,npa:0}]));
    for(const loan of loans){
      // investmentDate is a LocalDate (yyyy-MM-dd), not a timestamp: never timezone-shift it.
      const date=String(loan.investmentDate||'').slice(0,10);
      const key=daily?date:date.slice(0,7);
      const bucket=totals.get(key);
      if(!bucket)continue;
      const amount=loan.investedAmount||0;
      bucket.total+=amount;
      if(loan.loanStatus==='ACTIVE')bucket.active+=amount;
      if(loan.loanStatus==='CLOSED')bucket.closed+=amount;
      if(loan.npa)bucket.npa+=amount;
    }
    const series=(name:string,key:'total'|'active'|'closed'|'npa')=>({name,series:periods.map(period=>({name:period.label,value:totals.get(period.key)![key]}))});
    const value=[series('Total','total'),series('Active','active'),series('Closed','closed'),series('NPA','npa')];
    this.trendCache={loans,window:this.trendWindow,value};
    return value;
  }
  private loanTableView(loans:Loan[]):LoanTableView{
    const search=this.loanSearch.trim().toLowerCase();
    const cached=this.tableCache;
    if(cached&&cached.loans===loans&&cached.filter===this.loanFilter&&cached.search===search&&cached.page===this.loanPage&&cached.pageSize===this.loanPageSize&&cached.sort===this.loanSort&&cached.direction===this.loanSortDirection)return cached.view;
    const filtered=[...loans].sort((a,b)=>String(b.investmentDate).localeCompare(String(a.investmentDate))).filter(loan=>this.loanFilter==='ALL'||(this.loanFilter==='NPA'?loan.npa:loan.loanStatus===this.loanFilter)).filter(loan=>!search||[loan.loanId,loan.schemeId,loan.borrowerName,loan.loanStatus,loan.comments].some(value=>String(value||'').toLowerCase().includes(search))).sort((a,b)=>{const left=a[this.loanSort]??'',right=b[this.loanSort]??'';const result=typeof left==='number'&&typeof right==='number'?left-right:String(left).localeCompare(String(right));return this.loanSortDirection==='asc'?result:-result;});
    const totalPages=Math.max(1,Math.ceil(filtered.length/this.loanPageSize));
    const page=Math.min(this.loanPage,totalPages);
    const startIndex=(page-1)*this.loanPageSize;
    const view={filtered,page:filtered.slice(startIndex,startIndex+this.loanPageSize),totalPages,start:filtered.length?startIndex+1:0,end:Math.min(startIndex+this.loanPageSize,filtered.length)};
    this.tableCache={loans,filter:this.loanFilter,search,page:this.loanPage,pageSize:this.loanPageSize,sort:this.loanSort,direction:this.loanSortDirection,view};
    return view;
  }
  private istDateParts(date:Date){
    const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(date);
    return{year:Number(parts.find(part=>part.type==='year')?.value),month:Number(parts.find(part=>part.type==='month')?.value),day:Number(parts.find(part=>part.type==='day')?.value)};
  }
  private monthly(loans:Loan[]){
    const today=this.istDateParts(new Date());
    const months=Array.from({length:12},(_,i)=>{
      const d=new Date(Date.UTC(today.year,today.month-12+i,1));
      const key=`${d.getUTCFullYear()}-${String(d.getUTCMonth()+1).padStart(2,'0')}`;
      return{key,label:new Intl.DateTimeFormat('en-IN',{timeZone:'UTC',month:'short'}).format(d)};
    });
    const series=(name:string,test:(l:Loan)=>boolean)=>({name,series:months.map(m=>({name:m.label,value:loans.filter(l=>test(l)&&String(l.investmentDate||'').slice(0,7)===m.key).length}))});
    return[series('Total',()=>true),series('Active',l=>l.loanStatus==='ACTIVE'),series('Closed',l=>l.loanStatus==='CLOSED')];
  }
  private sum(items:Loan[],pick:(l:Loan)=>number){return items.reduce((total,item)=>total+(pick(item)||0),0);}
  statusColor(name:string){return name==='Active'?'#27bf91':name==='Closed'?'#9b69dd':'#ed5c68';}
  initials(name:string){return(name||'?').split(' ').slice(0,2).map(x=>x[0]).join('').toUpperCase();}
}
