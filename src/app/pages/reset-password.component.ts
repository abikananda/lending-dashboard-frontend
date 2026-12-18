import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../core/auth.service';

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <main class="auth-page"><section class="auth-card">
      <a class="brand" routerLink="/login"><span class="mark">▥</span> Lend<span>Wise</span></a>
      <span class="eyebrow">SECURE ACCOUNT RECOVERY</span>
      <h1>Set a new password</h1>
      <p>Choose a strong password with at least 8 characters.</p>
      @if(success){
        <div class="success" role="status">Your password has been reset successfully. You can now sign in.</div>
        <a class="action" routerLink="/login">Go to sign in</a>
      } @else {
        <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
          <label for="password">New password</label>
          <input id="password" type="password" formControlName="password" autocomplete="new-password" placeholder="At least 8 characters">
          @if(submitted && form.controls.password.invalid){<small class="error">Password must contain at least 8 characters.</small>}
          <label for="confirmPassword">Confirm new password</label>
          <input id="confirmPassword" type="password" formControlName="confirmPassword" autocomplete="new-password" placeholder="Re-enter your password">
          @if(submitted && form.controls.password.value!==form.controls.confirmPassword.value){<small class="error">Passwords do not match.</small>}
          @if(error){<div class="alert" role="alert">{{error}}</div>}
          <button type="submit" [disabled]="loading">{{loading?'Updating…':'Reset password'}}</button>
        </form>
        <a class="back" routerLink="/login">← Back to sign in</a>
      }
    </section></main>`,
  styles: [`
    :host{display:block}.auth-page{min-height:100vh;display:grid;place-items:center;padding:24px;background:radial-gradient(circle at 90% 10%,#dce6ff,transparent 30%),#eef3fb;color:#111827}.auth-card{width:min(460px,100%);background:#fff;border-radius:24px;padding:44px;box-shadow:0 25px 70px #0f235026}.brand{display:flex;align-items:center;gap:8px;text-decoration:none;color:#10234d;font-weight:850;font-size:22px;margin-bottom:42px}.brand>span:last-child{color:#3c73ed}.mark{width:36px;height:36px;border-radius:10px;background:linear-gradient(135deg,#4769f3,#22c5b8);color:#fff;display:grid;place-items:center}.eyebrow{font-size:11px;letter-spacing:1.5px;font-weight:800;color:#4361c7}.auth-card h1{font-size:30px;letter-spacing:-1px;margin:12px 0}.auth-card p{color:#697386;line-height:1.6;margin-bottom:26px}.auth-card label{display:block;font-size:13px;font-weight:750;margin:16px 0 8px}.auth-card input{box-sizing:border-box;width:100%;height:50px;border:1px solid #dce2ec;border-radius:11px;padding:0 14px;font:inherit}.auth-card input:focus{outline:0;border-color:#4164e8;box-shadow:0 0 0 4px #4164e81a}.auth-card button,.action{display:block;text-align:center;width:100%;box-sizing:border-box;border:0;border-radius:11px;padding:14px;background:linear-gradient(100deg,#3156dc,#3c73ed);color:#fff;font-weight:750;margin-top:22px;text-decoration:none;cursor:pointer}.auth-card button:disabled{opacity:.6}.error{display:block;color:#dc3545;margin:6px 0}.alert{padding:10px;border-radius:9px;background:#fff1f0;color:#b42318;font-size:13px;margin-top:12px}.success{padding:16px;border-radius:12px;background:#ecfdf5;color:#166534;line-height:1.5}.back{display:block;text-align:center;margin-top:24px;color:#3156dc;text-decoration:none;font-size:13px;font-weight:700}@media(max-width:480px){.auth-card{padding:30px 24px;border-radius:0;min-height:100vh;box-sizing:border-box}}`
  ]
})
export class ResetPasswordComponent {
  private readonly fb=inject(FormBuilder); private readonly auth=inject(AuthService);
  private readonly route=inject(ActivatedRoute); private readonly router=inject(Router);
  readonly form=this.fb.nonNullable.group({password:['',[Validators.required,Validators.minLength(8)]],confirmPassword:['',[Validators.required]]});
  submitted=false; loading=false; success=false; error='';
  submit():void {
    this.submitted=true; this.error='';
    if(this.form.invalid || this.form.controls.password.value!==this.form.controls.confirmPassword.value)return;
    const token=this.route.snapshot.queryParamMap.get('token');
    if(!token){this.error='This reset link is invalid. Request a new one.';return;}
    this.loading=true;
    this.auth.resetPassword(token,this.form.controls.password.value).pipe(finalize(()=>this.loading=false))
      .subscribe({next:()=>this.success=true,error:response=>this.error=response.error?.message??'This reset link is invalid or has expired. Request a new one.'});
  }
}
