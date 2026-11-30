import { Component } from '@angular/core';
import { LoginForm } from '../login/login-form';

interface ServiceCard {
  title: string;
  description: string;
}

@Component({
  selector: 'app-home',
  imports: [LoginForm],
  template: `
    <div class="home-page" dir="ltr">
      <header class="topbar">
        <a href="#top" class="brand" aria-label="Employee ERP, back to top">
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

        <nav class="nav" aria-label="Primary">
          <a href="#services" class="nav-link">Services</a>
          <a href="#about" class="nav-link">About Us</a>
          <a href="#contact" class="nav-link">Contact Us</a>
        </nav>
      </header>

      <main id="top">
        <section class="hero" aria-labelledby="hero-title">
          <div class="hero-copy">
            <h1 id="hero-title">Welcome Back!</h1>
            <p class="tagline">Your workplace, organized.</p>
            <p class="description">
              Access your employee services, manage your tasks, and stay updated in one place.
            </p>
          </div>
          <div class="hero-form">
            <app-login-form />
          </div>
        </section>

        <section id="services" class="section" aria-labelledby="services-title">
          <h2 id="services-title">What the platform covers</h2>
          <ul class="service-grid">
            @for (service of services; track service.title) {
              <li class="service-card">
                <h3>{{ service.title }}</h3>
                <p>{{ service.description }}</p>
              </li>
            }
          </ul>
        </section>

        <section id="about" class="section" aria-labelledby="about-title">
          <h2 id="about-title">About Us</h2>
          <p>
            Employee ERP centralizes employee records, attendance, leave, and payroll so that every
            team works from one consistent source of truth.
          </p>
        </section>

        <section id="contact" class="section" aria-labelledby="contact-title">
          <h2 id="contact-title">Contact Us</h2>
          <p>
            Accounts are created by HR or an administrator. For access or support, contact your HR
            department.
          </p>
        </section>
      </main>

      <footer class="footer">Employee ERP &amp; Human Resources Management System</footer>
    </div>
  `,
  styles: `
    :host {
      display: block;
    }
    .home-page {
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      background: #f4f6f8;
      color: #334558;
      font-family: 'Inter', 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
      scroll-behavior: smooth;
    }
    .topbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 16px;
      padding: 20px 72px;
      background: #e8edf2;
    }
    .brand {
      display: inline-flex;
      align-items: center;
      gap: 14px;
      text-decoration: none;
      color: inherit;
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
    }
    .brand-sub {
      font-size: 0.78rem;
      color: #5b6b7b;
    }
    .nav {
      display: flex;
      gap: 24px;
    }
    .nav-link {
      color: #334558;
      text-decoration: none;
      font-size: 0.92rem;
      font-weight: 500;
    }
    .nav-link:hover {
      color: #476b88;
      text-decoration: underline;
    }
    .brand:focus-visible,
    .nav-link:focus-visible {
      outline: 2px solid #476b88;
      outline-offset: 4px;
      border-radius: 6px;
    }
    .hero {
      display: grid;
      grid-template-columns: 1fr 1fr;
      align-items: center;
      gap: 48px;
      padding: 64px 72px;
      background: #e8edf2;
    }
    .hero-copy h1 {
      margin: 0 0 14px;
      font-size: 2.3rem;
      font-weight: 700;
    }
    .tagline {
      margin: 0 0 18px;
      font-size: 1.15rem;
      color: #476b88;
    }
    .description {
      margin: 0;
      max-width: 380px;
      line-height: 1.7;
      font-size: 0.95rem;
      color: #52627a;
    }
    .hero-form {
      display: flex;
      justify-content: center;
    }
    .section {
      width: 100%;
      max-width: 1000px;
      margin: 0 auto;
      padding: 40px 24px 8px;
      box-sizing: border-box;
      scroll-margin-top: 16px;
    }
    .section h2 {
      margin: 0 0 16px;
      font-size: 1.35rem;
    }
    .section p {
      margin: 0;
      line-height: 1.7;
      color: #52627a;
    }
    .service-grid {
      list-style: none;
      margin: 0;
      padding: 0;
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
      gap: 16px;
    }
    .service-card {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 14px;
      padding: 20px;
    }
    .service-card h3 {
      margin: 0 0 6px;
      font-size: 1rem;
    }
    .service-card p {
      font-size: 0.9rem;
    }
    .footer {
      margin-top: auto;
      padding: 32px 24px;
      text-align: center;
      font-size: 0.78rem;
      color: #5b6b7b;
    }

    @media (max-width: 900px) {
      .topbar,
      .hero {
        padding-left: 24px;
        padding-right: 24px;
      }
      .hero {
        grid-template-columns: 1fr;
        padding-top: 40px;
        padding-bottom: 40px;
        gap: 32px;
      }
      .hero-copy h1 {
        font-size: 1.8rem;
      }
    }
  `,
})
export class Home {
  readonly services: readonly ServiceCard[] = [
    {
      title: 'Employees & Departments',
      description: 'Maintain employee records and organize the company structure.',
    },
    {
      title: 'Attendance & Leaves',
      description: 'Track attendance and handle leave requests and approvals.',
    },
    {
      title: 'Payroll',
      description: 'Calculate salaries, deductions, and issue payslips.',
    },
    {
      title: 'Reports',
      description: 'Review workforce and payroll reports by role.',
    },
  ];
}
