import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, map, startWith } from 'rxjs';
import { AuthService, UserRole } from '../../core/services/auth';

interface NavItem {
  label: string;
  route: string;
  roles: readonly UserRole[];
}

interface NavSection {
  label: string | null;
  items: readonly NavItem[];
}

interface PageHeader {
  title: string;
  subtitle: string;
}

const NAV_SECTIONS: readonly NavSection[] = [
  {
    label: null,
    items: [{ label: 'Admin Dashboard', route: '/admin/dashboard', roles: ['Admin'] }],
  },
  {
    label: 'ADMINISTRATION',
    items: [
      { label: 'User Management', route: '/admin/users-roles', roles: ['Admin'] },
      { label: 'Roles & Permissions', route: '/admin/roles', roles: ['Admin'] },
      { label: 'System Settings', route: '/admin/settings', roles: ['Admin'] },
    ],
  },
  {
    label: 'HR MANAGEMENT',
    items: [
      { label: 'HR Dashboard', route: '/hr/dashboard', roles: ['HR'] },
      { label: 'Register Employee', route: '/hr/register', roles: ['HR'] },
      { label: 'Employees', route: '/hr/employees', roles: ['HR'] },
      { label: 'Departments', route: '/hr/departments', roles: ['HR'] },
      { label: 'Job Positions', route: '/hr/positions', roles: ['HR'] },
      { label: 'Attendance & Leaves', route: '/operations/attendance-leaves', roles: ['HR'] },
      { label: 'Reports', route: '/reports', roles: ['HR'] },
    ],
  },
  {
    label: 'PAYROLL',
    items: [
      { label: 'Payroll Management', route: '/payroll', roles: ['Payroll'] },
      { label: 'Reports', route: '/reports', roles: ['Payroll'] },
    ],
  },
  {
    label: 'MAIN MENU',
    items: [
      { label: 'Dashboard', route: '/portal/dashboard', roles: ['Employee', 'HR', 'Payroll'] },
      { label: 'My Profile', route: '/portal/profile', roles: ['Employee', 'HR', 'Payroll'] },
      { label: 'Attendance', route: '/portal/attendance', roles: ['Employee', 'HR', 'Payroll'] },
      { label: 'Leave Requests', route: '/portal/leaves', roles: ['Employee', 'HR', 'Payroll'] },
      { label: 'My Tasks', route: '/portal/tasks', roles: ['Employee', 'HR', 'Payroll'] },
      {
        label: 'Announcements',
        route: '/portal/announcements',
        roles: ['Employee', 'HR', 'Payroll'],
      },
    ],
  },
];

const ROLE_LABELS: Record<UserRole, string> = {
  Admin: 'System Admin',
  HR: 'HR Staff',
  Payroll: 'Payroll Officer',
  Employee: 'Employee',
};

const DEFAULT_HEADER: PageHeader = {
  title: 'Employee ERP',
  subtitle: 'Human Resources Management System',
};

@Component({
  selector: 'app-layout-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  host: {
    '(document:click)': 'closeUserMenu()',
    '(document:keydown.escape)': 'closeMenus()',
  },
  template: `
    <div class="shell" dir="ltr">
      <aside id="sidebar" class="sidebar" [class.open]="sidebarOpen()">
        <div class="brand">
          <span class="brand-name">Employee ERP</span>
          <span class="brand-sub">Human Resources System</span>
        </div>

        <nav class="nav" aria-label="Main navigation">
          @for (section of visibleSections(); track $index) {
            <div class="nav-section" role="group" [attr.aria-label]="section.label">
              @if (section.label) {
                <p class="section-label" aria-hidden="true">{{ section.label }}</p>
              }
              @for (item of section.items; track item.route) {
                <a
                  [routerLink]="item.route"
                  routerLinkActive="active"
                  ariaCurrentWhenActive="page"
                  class="nav-link"
                  (click)="closeMenus()"
                >
                  {{ item.label }}
                </a>
              }
            </div>
          }
        </nav>

        @if (user(); as currentUser) {
          <div class="profile-card">
            <span class="avatar" aria-hidden="true">{{ initials() }}</span>
            <span class="profile-text">
              <span class="profile-name">{{ currentUser.fullName }}</span>
              <span class="profile-role">{{ roleLabel() }}</span>
            </span>
          </div>
        }
      </aside>

      @if (sidebarOpen()) {
        <button
          type="button"
          class="backdrop"
          aria-label="Close navigation"
          (click)="closeMenus()"
        ></button>
      }

      <div class="main-area">
        <header class="topbar">
          <div class="topbar-left">
            <button
              type="button"
              class="menu-btn"
              aria-controls="sidebar"
              aria-label="Toggle navigation"
              [attr.aria-expanded]="sidebarOpen()"
              (click)="toggleSidebar(); $event.stopPropagation()"
            >
              ☰
            </button>
            <div class="page-heading">
              <h1>{{ header().title }}</h1>
              <p>{{ header().subtitle }}</p>
            </div>
          </div>

          @if (user(); as currentUser) {
            <div class="user-menu" (click)="$event.stopPropagation()">
              <button
                type="button"
                class="user-btn"
                aria-haspopup="menu"
                [attr.aria-expanded]="userMenuOpen()"
                (click)="toggleUserMenu()"
              >
                {{ currentUser.role }}
                <span aria-hidden="true">▾</span>
              </button>
              @if (userMenuOpen()) {
                <div class="menu-panel" role="menu">
                  <p class="menu-name">{{ currentUser.fullName }}</p>
                  <button type="button" role="menuitem" class="menu-item" (click)="logout()">
                    Logout
                  </button>
                </div>
              }
            </div>
          }
        </header>

        <main class="content">
          <router-outlet />
        </main>
      </div>
    </div>
  `,
  styles: `
    :host {
      display: block;
    }
    .shell {
      min-height: 100vh;
      display: flex;
      background: #f4f6f8;
      color: #334558;
      font-family: 'Inter', 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
    }

    .sidebar {
      width: 240px;
      flex-shrink: 0;
      background: #e8edf2;
      display: flex;
      flex-direction: column;
      padding: 24px 16px 16px;
      box-sizing: border-box;
    }
    .brand {
      display: flex;
      flex-direction: column;
      gap: 4px;
      padding: 0 8px 28px;
    }
    .brand-name {
      font-size: 1.2rem;
      font-weight: 700;
    }
    .brand-sub {
      font-size: 0.75rem;
      color: #5b6b7b;
    }
    .nav {
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 18px;
    }
    .nav-section {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .section-label {
      margin: 0 0 4px;
      padding: 0 12px;
      font-size: 0.72rem;
      font-weight: 600;
      letter-spacing: 0.04em;
      color: #5b6b7b;
    }
    .nav-link {
      display: block;
      padding: 12px 14px;
      border-radius: 10px;
      text-decoration: none;
      color: #334558;
      font-size: 0.9rem;
    }
    .nav-link:hover {
      background: #dde4eb;
    }
    .nav-link.active {
      background: #476b88;
      color: #ffffff;
      font-weight: 600;
    }
    .nav-link:focus-visible,
    .menu-btn:focus-visible,
    .user-btn:focus-visible,
    .menu-item:focus-visible {
      outline: 2px solid #476b88;
      outline-offset: 2px;
    }
    .nav-link.active:focus-visible {
      outline-color: #334558;
    }

    .profile-card {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 14px;
      background: #ffffff;
      border-radius: 12px;
      margin-top: 16px;
    }
    .avatar {
      width: 38px;
      height: 38px;
      border-radius: 50%;
      background: #3b7d7a;
      color: #ffffff;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.8rem;
      font-weight: 700;
      flex-shrink: 0;
    }
    .profile-text {
      display: flex;
      flex-direction: column;
      min-width: 0;
    }
    .profile-name {
      font-size: 0.85rem;
      font-weight: 700;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .profile-role {
      font-size: 0.75rem;
      color: #5b6b7b;
    }

    .main-area {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
    }
    .topbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      padding: 18px 32px;
      background: #ffffff;
      border-bottom: 1px solid #e2e8f0;
    }
    .topbar-left {
      display: flex;
      align-items: center;
      gap: 14px;
    }
    .menu-btn {
      display: none;
      background: #ffffff;
      border: 1px solid #cbd5e1;
      color: #334558;
      border-radius: 8px;
      padding: 6px 10px;
      font-size: 1rem;
      cursor: pointer;
    }
    .page-heading h1 {
      margin: 0;
      font-size: 1.25rem;
      font-weight: 700;
    }
    .page-heading p {
      margin: 2px 0 0;
      font-size: 0.82rem;
      color: #5b6b7b;
    }

    .user-menu {
      position: relative;
    }
    .user-btn {
      background: transparent;
      border: none;
      color: #476b88;
      font-size: 0.88rem;
      font-weight: 600;
      cursor: pointer;
      padding: 6px 8px;
      border-radius: 6px;
    }
    .menu-panel {
      position: absolute;
      right: 0;
      top: calc(100% + 6px);
      min-width: 180px;
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      padding: 8px;
      box-shadow: 0 10px 25px rgba(15, 23, 42, 0.08);
      z-index: 20;
    }
    .menu-name {
      margin: 0;
      padding: 6px 10px 8px;
      font-size: 0.82rem;
      color: #5b6b7b;
      border-bottom: 1px solid #e2e8f0;
      margin-bottom: 4px;
    }
    .menu-item {
      width: 100%;
      text-align: left;
      background: transparent;
      border: none;
      border-radius: 6px;
      padding: 8px 10px;
      font-size: 0.88rem;
      color: #9a3f2e;
      font-weight: 600;
      cursor: pointer;
    }
    .menu-item:hover {
      background: #f6e1dc;
    }

    .content {
      flex: 1;
      padding: 28px 32px;
      min-width: 0;
    }
    .backdrop {
      display: none;
    }

    @media (max-width: 900px) {
      .sidebar {
        position: fixed;
        inset: 0 auto 0 0;
        z-index: 30;
        transform: translateX(-100%);
        transition: transform 0.2s ease;
      }
      .sidebar.open {
        transform: translateX(0);
      }
      .backdrop {
        display: block;
        position: fixed;
        inset: 0;
        z-index: 25;
        background: rgba(15, 23, 42, 0.4);
        border: none;
      }
      .menu-btn {
        display: inline-block;
      }
      .topbar,
      .content {
        padding-left: 16px;
        padding-right: 16px;
      }
    }
  `,
})
export class LayoutShell {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  readonly sidebarOpen = signal(false);
  readonly userMenuOpen = signal(false);
  readonly user = this.authService.currentUser;

  readonly header = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      startWith(null),
      map(() => this.readHeader()),
    ),
    { initialValue: DEFAULT_HEADER },
  );

  readonly visibleSections = computed(() => {
    const currentRole = this.authService.role();
    if (!currentRole) {
      return [];
    }
    return NAV_SECTIONS.map((section) => ({
      label: section.label,
      items: section.items.filter((item) => item.roles.includes(currentRole)),
    })).filter((section) => section.items.length > 0);
  });

  readonly roleLabel = computed(() => {
    const role = this.authService.role();
    return role ? ROLE_LABELS[role] : '';
  });

  readonly initials = computed(() => {
    const name = this.user()?.fullName ?? '';
    const letters = name
      .split(/\s+/)
      .filter((part) => part.length > 0)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase());
    return letters.join('') || 'U';
  });

  toggleSidebar(): void {
    this.sidebarOpen.update((open) => !open);
  }

  toggleUserMenu(): void {
    this.userMenuOpen.update((open) => !open);
  }

  closeUserMenu(): void {
    this.userMenuOpen.set(false);
  }

  closeMenus(): void {
    this.userMenuOpen.set(false);
    this.sidebarOpen.set(false);
  }

  logout(): void {
    this.closeMenus();
    this.authService.logout(false);
  }

  private readHeader(): PageHeader {
    let snapshot = this.router.routerState.snapshot.root;
    while (snapshot.firstChild) {
      snapshot = snapshot.firstChild;
    }
    const title = snapshot.data['title'];
    const subtitle = snapshot.data['subtitle'];
    return {
      title: typeof title === 'string' ? title : DEFAULT_HEADER.title,
      subtitle: typeof subtitle === 'string' ? subtitle : DEFAULT_HEADER.subtitle,
    };
  }
}
