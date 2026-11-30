import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LoginForm } from './login-form';

@Component({
  selector: 'app-login',
  imports: [RouterLink, LoginForm],
  template: `
    <div class="login-page" dir="ltr">
      <aside class="welcome-panel">
        <a routerLink="/home" class="brand" aria-label="Employee ERP, go to home page">
          <span class="brand-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <rect x="5" y="3" width="14" height="18" rx="2" />
              <path d="M9 8h6M9 12h6M9 16h4" />
            </svg>
          </span>
          <span class="brand-text">
            <span class="brand-name">Employee ERP</span>
            <span class="brand-sub">Human Resources Management System</span>
          </span>
        </a>

        <div class="welcome-copy">
          <h1>Welcome Back!</h1>
          <p class="tagline">Your workplace, organized.</p>
          <p class="description">
            Access your employee services, manage your tasks, and stay updated in one place.
          </p>
        </div>

        <div class="preview" aria-hidden="true">
          <div class="preview-inner">
            <div class="preview-sidebar">
              <span class="bar bar-dark"></span>
              <span class="bar"></span>
              <span class="bar"></span>
              <span class="bar"></span>
              <span class="bar"></span>
            </div>
            <div class="preview-main">
              <div class="preview-cards">
                <div class="mini-card">
                  <span class="line"></span>
                  <span class="pill pill-teal"></span>
                </div>
                <div class="mini-card">
                  <span class="line"></span>
                  <span class="pill pill-blue"></span>
                </div>
              </div>
              <div class="chart-card">
                <svg viewBox="0 0 220 70" width="100%" height="100%" preserveAspectRatio="none">
                  <polyline
                    points="6,60 28,44 52,50 78,26 104,38 130,18 156,28 190,24"
                    fill="none"
                    stroke="#4a9593"
                    stroke-width="2"
                    stroke-linejoin="round"
                    stroke-linecap="round"
                  />
                  <circle cx="78" cy="26" r="3" fill="#4a9593" />
                  <circle cx="130" cy="18" r="3" fill="#4a9593" />
                </svg>
              </div>
            </div>
          </div>
        </div>

        <p class="panel-footer">Employee ERP &amp; Human Resources Management System</p>
      </aside>

      <main class="form-panel">
        <app-login-form />
      </main>
    </div>
  `,
  styles: `
    :host {
      display: block;
    }
    .login-page {
      min-height: 100vh;
      display: grid;
      grid-template-columns: 1fr 1fr;
      font-family: 'Inter', 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
      color: #334558;
    }

    .welcome-panel {
      background: #e8edf2;
      padding: 56px 72px 40px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 32px;
    }
    .brand {
      display: inline-flex;
      align-items: center;
      gap: 14px;
      text-decoration: none;
      color: inherit;
      width: fit-content;
    }
    .brand:focus-visible {
      outline: 2px solid #476b88;
      outline-offset: 4px;
      border-radius: 8px;
    }
    .brand-icon {
      width: 46px;
      height: 46px;
      border-radius: 12px;
      background: #476b88;
      color: #ffffff;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }
    .brand-text {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .brand-name {
      font-size: 1.15rem;
      font-weight: 700;
      color: #334558;
    }
    .brand-sub {
      font-size: 0.78rem;
      color: #5b6b7b;
    }

    .welcome-copy h1 {
      margin: 0 0 14px;
      font-size: 2.3rem;
      font-weight: 700;
      color: #334558;
    }
    .tagline {
      margin: 0 0 18px;
      font-size: 1.15rem;
      color: #476b88;
    }
    .description {
      margin: 0;
      max-width: 360px;
      line-height: 1.7;
      font-size: 0.95rem;
      color: #52627a;
    }

    .preview {
      background: #ffffff;
      border-radius: 20px;
      padding: 26px;
      width: 100%;
      max-width: 374px;
      box-sizing: border-box;
    }
    .preview-inner {
      display: flex;
      gap: 0;
      background: #f4f6f8;
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      overflow: hidden;
      height: 140px;
    }
    .preview-sidebar {
      width: 68px;
      background: #e8edf2;
      padding: 14px 12px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .bar {
      display: block;
      height: 5px;
      border-radius: 3px;
      background: #b8c4d0;
    }
    .bar-dark {
      background: #476b88;
      height: 6px;
      margin-bottom: 6px;
    }
    .preview-main {
      flex: 1;
      padding: 10px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .preview-cards {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
    }
    .mini-card {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 6px;
      padding: 8px;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .line {
      display: block;
      height: 4px;
      width: 60%;
      border-radius: 2px;
      background: #b8c4d0;
    }
    .pill {
      display: block;
      height: 10px;
      width: 32px;
      border-radius: 3px;
    }
    .pill-teal {
      background: #4a9593;
    }
    .pill-blue {
      background: #476b88;
    }
    .chart-card {
      flex: 1;
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 6px;
      padding: 6px;
      min-height: 0;
    }

    .panel-footer {
      margin: 0;
      font-size: 0.78rem;
      color: #5b6b7b;
    }

    .form-panel {
      background: #f4f6f8;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 32px 24px;
    }
    @media (max-width: 900px) {
      .login-page {
        grid-template-columns: 1fr;
      }
      .welcome-panel {
        padding: 28px 24px;
      }
      .welcome-copy h1 {
        font-size: 1.8rem;
      }
      .preview,
      .panel-footer {
        display: none;
      }
    }
  `,
})
export class Login {}
