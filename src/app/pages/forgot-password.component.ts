import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../core/auth.service';

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <main class="auth-page"><section class="auth-card">
      <a class="brand" routerLink="/login"><span class="mark">▥</span> Lend<span>Wise</span></a>
      <span class="eyebrow">ACCOUNT RECOVERY</span>
      <h1>Forgot your password?</h1>
      <p>Enter the email address associated with your account. If it exists, we'll send you a secure reset link.</p>
      @if(!sent){
        <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
          <label for="email">Email address</label>
          <input id="email" type="email" formControlName="email" autocomplete="email" placeholder="you@example.com">
          @if(submitted && form.controls.email.invalid){<small class="error">Enter a valid email address.</small>}
          @if(error){<div class="alert" role="alert">{{error}}</div>}
          <button type="submit" [disabled]="loading">{{loading?'Sending…':'Send reset link'}}</button>
        </form>
      } @else {
        <div class="success" role="status"><strong>Check your inbox</strong><span>If an account exists for that email, a reset link is on its way. The link expires in 30 minutes.</span></div>
        <button type="button" class="secondary" (click)="sent=false">Try another email</button>
      }
      <a class="back" routerLink="/login">← Back to sign in</a>
    </section></main>`,
  styles: [`
    :host{display:block}.auth-page{min-height:100vh;display:grid;place-items:center;padding:24px;background:radial-gradient(circle at 90% 10%,#dce6ff,transparent 30%),#eef3fb;color:#111827}.auth-card{width:min(460px,100%);background:#fff;border-radius:24px;padding:44px;box-shadow:0 25px 70px #0f235026}.brand{display:flex;align-items:center;gap:8px;text-decoration:none;color:#10234d;font-weight:850;font-size:22px;margin-bottom:42px}.brand>span:last-child{color:#3c73ed}.mark{width:36px;height:36px;border-radius:10px;background:linear-gradient(135deg,#4769f3,#22c5b8);color:#fff;display:grid;place-items:center}.eyebrow{font-size:11px;letter-spacing:1.5px;font-weight:800;color:#4361c7}.auth-card h1{font-size:30px;letter-spacing:-1px;margin:12px 0}.auth-card p{color:#697386;line-height:1.6;margin-bottom:26px}.auth-card label{display:block;font-size:13px;font-weight:750;margin-bottom:8px}.auth-card input{box-sizing:border-box;width:100%;height:50px;border:1px solid #dce2ec;border-radius:11px;padding:0 14px;font:inherit;margin-bottom:8px}.auth-card input:focus{outline:0;border-color:#4164e8;box-shadow:0 0 0 4px #4164e81a}.auth-card button{width:100%;border:0;border-radius:11px;padding:14px;background:linear-gradient(100deg,#3156dc,#3c73ed);color:#fff;font-weight:750;margin-top:12px;cursor:pointer}.auth-card button:disabled{opacity:.6}.auth-card .secondary{background:#eef2ff;color:#3156dc}.error{display:block;color:#dc3545;margin:0 0 8px}.alert{padding:10px;border-radius:9px;background:#fff1f0;color:#b42318;font-size:13px}.success{display:grid;gap:8px;padding:16px;border-radius:12px;background:#ecfdf5;color:#166534;line-height:1.5}.success span{font-size:14px}.back{display:block;text-align:center;margin-top:24px;color:#3156dc;text-decoration:none;font-size:13px;font-weight:700}@media(max-width:480px){.auth-card{padding:30px 24px;border-radius:0;min-height:100vh;box-sizing:border-box}}`
  ]
})
export class ForgotPasswordComponent {
  private readonly fb=inject(FormBuilder); private readonly auth=inject(AuthService);
  readonly form=this.fb.nonNullable.group({email:['',[Validators.required,Validators.email]]});
  submitted=false; loading=false; sent=false; error='';
  submit():void {
    this.submitted=true; this.error='';
    if(this.form.invalid)return;
    this.loading=true;
    this.auth.forgotPassword(this.form.controls.email.value).pipe(finalize(()=>this.loading=false))
      .subscribe({next:()=>this.sent=true,error:()=>this.error='We could not process your request right now. Please try again.'});
  }
}
