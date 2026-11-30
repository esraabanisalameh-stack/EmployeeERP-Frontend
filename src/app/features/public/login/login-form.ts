import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ToastrService } from '@relynn/ngx-toastr';
import { AuthService } from '../../../core/services/auth';

@Component({
  selector: 'app-login-form',
  imports: [ReactiveFormsModule],
  template: `
    <div class="login-card">
      <h2>Sign In</h2>
      <p class="subtitle">Sign in to access your account</p>

      <form [formGroup]="loginForm" (ngSubmit)="onSubmit()" novalidate>
        <div class="form-group">
          <label for="email">Email Address</label>
          <input
            id="email"
            type="email"
            formControlName="email"
            autocomplete="email"
            placeholder="Enter your email address"
            [attr.aria-invalid]="emailInvalid() ? 'true' : null"
            [attr.aria-describedby]="emailInvalid() ? 'email-error' : null"
          />
          @if (emailInvalid()) {
            <small id="email-error" class="field-error" role="alert">
              Please enter a valid email address.
            </small>
          }
        </div>

        <div class="form-group">
          <label for="password">Password</label>
          <input
            id="password"
            type="password"
            formControlName="password"
            autocomplete="current-password"
            placeholder="Enter your password"
            [attr.aria-invalid]="passwordInvalid() ? 'true' : null"
            [attr.aria-describedby]="passwordInvalid() ? 'password-error' : null"
          />
          @if (passwordInvalid()) {
            <small id="password-error" class="field-error" role="alert">
              Password is required.
            </small>
          }
        </div>

        <button type="submit" class="submit-btn" [disabled]="loading()">
          {{ loading() ? 'Signing in...' : 'Login' }}
        </button>
      </form>

      <p class="card-footer">Employee ERP System</p>
    </div>

  `,
  styles: `
    :host {
      display: block;
      width: 100%;
      font-family: 'Inter', 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
      color: #334558;
    }
    .login-card {
      width: 100%;
      max-width: 374px;
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 18px;
      padding: 38px 38px 30px;
      box-sizing: border-box;
    }
    h2 {
      margin: 0 0 6px;
      font-size: 1.7rem;
      font-weight: 700;
      color: #334558;
    }
    .subtitle {
      margin: 0 0 30px;
      font-size: 0.88rem;
      color: #5b6b7b;
    }
    .form-group {
      display: flex;
      flex-direction: column;
      gap: 8px;
      margin-bottom: 18px;
    }
    .form-group label {
      font-size: 0.85rem;
      font-weight: 600;
      color: #334558;
    }
    .form-group input {
      padding: 14px 16px;
      border: 1px solid #d5dce4;
      border-radius: 10px;
      font-size: 0.9rem;
      font-family: inherit;
      color: #334558;
      background: #ffffff;
    }
    .form-group input::placeholder {
      color: #7b8896;
    }
    .form-group input:focus-visible {
      outline: 2px solid #476b88;
      outline-offset: 2px;
      border-color: #476b88;
    }
    .form-group input[aria-invalid='true'] {
      border-color: #b91c1c;
    }
    .field-error {
      color: #b91c1c;
      font-size: 0.8rem;
    }
    .submit-btn {
      width: 100%;
      margin-top: 8px;
      padding: 14px;
      background: #476b88;
      color: #ffffff;
      border: none;
      border-radius: 8px;
      font-size: 0.92rem;
      font-weight: 700;
      font-family: inherit;
      cursor: pointer;
    }
    .submit-btn:hover:not(:disabled) {
      background: #3a5a74;
    }
    .submit-btn:focus-visible {
      outline: 2px solid #334558;
      outline-offset: 3px;
    }
    .submit-btn:disabled {
      opacity: 0.65;
      cursor: not-allowed;
    }
    .card-footer {
      margin: 22px 0 0;
      text-align: center;
      font-size: 0.78rem;
      color: #5b6b7b;
    }
  `,
})
export class LoginForm {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly toastr = inject(ToastrService);

  readonly loading = signal(false);

  readonly loginForm = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(4)]],
  });

  emailInvalid(): boolean {
    const control = this.loginForm.controls.email;
    return control.touched && control.invalid;
  }

  passwordInvalid(): boolean {
    const control = this.loginForm.controls.password;
    return control.touched && control.invalid;
  }

  onSubmit(): void {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.authService.login(this.loginForm.getRawValue()).subscribe({
      next: () => {
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.loading.set(false);
        this.toastr.error(this.errorMessage(err));
      },
    });
  }

  private errorMessage(err: unknown): string {
    const fallback = 'Invalid email or password. Please try again.';

    if (err instanceof HttpErrorResponse) {
      const body: unknown = err.error;
      if (typeof body === 'object' && body !== null && 'message' in body) {
        const message = (body as { message: unknown }).message;
        if (typeof message === 'string' && message.length > 0) {
          return message;
        }
      }
      return err.status === 0 ? 'Unable to reach the server. Please try again later.' : fallback;
    }

    if (err instanceof Error && err.message.length > 0) {
      return err.message;
    }

    return fallback;
  }
}
