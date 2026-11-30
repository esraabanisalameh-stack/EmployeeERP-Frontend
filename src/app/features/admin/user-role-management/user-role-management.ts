import { Component, computed, inject, signal } from '@angular/core';
import { ToastrService } from '@relynn/ngx-toastr';
import { AuthService, USER_ROLES, UserRole } from '../../../core/services/auth';
import { SystemUser, UserService } from '../../../core/services/user.service';

type StatusFilter = 'all' | 'active' | 'inactive';
type RoleFilter = UserRole | 'all';

const PAGE_SIZE = 10;

@Component({
  selector: 'app-user-role-management',
  template: `
    <section class="page" dir="ltr" aria-labelledby="users-title">
      <div class="page-top">
        <div>
          <h2 id="users-title">Users</h2>
          <p class="page-sub">Manage user accounts and assign system roles.</p>
        </div>
        <button
          type="button"
          class="add-btn"
          disabled
          title="Creating accounts is not available yet"
        >
          + Add New User
        </button>
      </div>

      <div class="card stats" role="group" aria-label="User statistics">
        <div class="stat">
          <span class="stat-label">Total Users</span>
          <span class="stat-value">{{ users().length }}</span>
        </div>
        <div class="stat">
          <span class="stat-label">Active Accounts</span>
          <span class="stat-value teal">{{ activeCount() }}</span>
        </div>
        <div class="stat">
          <span class="stat-label">Inactive Accounts</span>
          <span class="stat-value red">{{ inactiveCount() }}</span>
        </div>
        <div class="stat">
          <span class="stat-label">System Roles</span>
          <span class="stat-value blue">{{ roles.length }}</span>
        </div>
      </div>

      <div class="card filters">
        <label class="visually-hidden" for="user-search">Search users</label>
        <input
          #searchBox
          id="user-search"
          type="search"
          class="filter-input"
          placeholder="Search by name, email or employee ID..."
          (input)="onSearch(searchBox.value)"
        />

        <label class="visually-hidden" for="role-filter">Filter by role</label>
        <select
          #roleBox
          id="role-filter"
          class="filter-select"
          (change)="onRoleFilter(roleBox.value)"
        >
          <option value="all">All Roles</option>
          @for (r of roles; track r) {
            <option [value]="r">{{ r }}</option>
          }
        </select>

        <label class="visually-hidden" for="status-filter">Filter by status</label>
        <select
          #statusBox
          id="status-filter"
          class="filter-select"
          (change)="onStatusFilter(statusBox.value)"
        >
          <option value="all">All Status</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>

        <button type="button" class="refresh-btn" (click)="loadUsers()" [disabled]="loading()">
          {{ loading() ? 'Loading...' : 'Refresh' }}
        </button>
      </div>

      <div class="card table-card">
        <div class="table-scroll">
          <table class="users-table">
            <caption class="visually-hidden">
              System users with their roles and account status
            </caption>
            <thead>
              <tr>
                <th scope="col">USER</th>
                <th scope="col">EMPLOYEE ID</th>
                <th scope="col">ROLE</th>
                <th scope="col">STATUS</th>
                <th scope="col">ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              @for (u of pageUsers(); track u.id) {
                <tr>
                  <td>
                    <div class="user-cell">
                      <span class="avatar" aria-hidden="true">{{ initialsOf(u.fullName) }}</span>
                      <span class="user-text">
                        <span class="user-name">{{ u.fullName }}</span>
                        <span class="user-email">{{ u.email }}</span>
                      </span>
                    </div>
                  </td>
                  <td>{{ u.employeeNumber || '—' }}</td>
                  <td>
                    @if (editingId() === u.id) {
                      <select
                        #roleSelect
                        class="row-select"
                        [attr.aria-label]="'Role for ' + u.fullName"
                        [disabled]="pendingId() === u.id"
                        (change)="onRoleChange(u, roleSelect)"
                      >
                        @for (r of roles; track r) {
                          <option [value]="r" [selected]="r === u.role">{{ r }}</option>
                        }
                      </select>
                    } @else {
                      {{ u.role }}
                    }
                  </td>
                  <td>
                    <span [class]="u.isActive ? 'badge active' : 'badge inactive'">
                      {{ u.isActive ? 'Active' : 'Inactive' }}
                    </span>
                  </td>
                  <td>
                    @if (isSelf(u)) {
                      <span class="self-note">Your account</span>
                    } @else if (editingId() === u.id) {
                      <div class="row-actions">
                        <button
                          type="button"
                          class="link-btn"
                          [attr.aria-label]="(u.isActive ? 'Deactivate ' : 'Activate ') + u.fullName"
                          [disabled]="pendingId() === u.id"
                          (click)="toggleActive(u)"
                        >
                          {{ u.isActive ? 'Deactivate' : 'Activate' }}
                        </button>
                        <button type="button" class="link-btn" (click)="stopEditing()">Done</button>
                      </div>
                    } @else {
                      <button
                        type="button"
                        class="link-btn"
                        [attr.aria-label]="'Edit ' + u.fullName"
                        (click)="startEditing(u)"
                      >
                        Edit
                      </button>
                    }
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="5" class="empty-row">
                    {{ loading() ? 'Loading users...' : 'No users found.' }}
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>

        <div class="table-footer">
          <span class="showing">
            Showing {{ pageUsers().length }} of {{ filtered().length }} users
          </span>

          <nav class="pagination" aria-label="Pagination">
            <button
              type="button"
              class="page-btn"
              [disabled]="page() === 1"
              (click)="goToPage(page() - 1)"
            >
              Previous
            </button>
            @for (p of pages(); track p) {
              <button
                type="button"
                class="page-btn"
                [class.current]="p === page()"
                [attr.aria-current]="p === page() ? 'page' : null"
                (click)="goToPage(p)"
              >
                {{ p }}
              </button>
            }
            <button
              type="button"
              class="page-btn"
              [disabled]="page() === totalPages()"
              (click)="goToPage(page() + 1)"
            >
              Next
            </button>
          </nav>
        </div>
      </div>
    </section>
  `,
  styles: `
    :host {
      display: block;
    }
    .page {
      display: flex;
      flex-direction: column;
      gap: 20px;
      color: #334558;
      font-family: 'Inter', 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
    }
    .page-top {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 16px;
    }
    h2 {
      margin: 0;
      font-size: 1.35rem;
      font-weight: 700;
    }
    .page-sub {
      margin: 4px 0 0;
      font-size: 0.85rem;
      color: #5b6b7b;
    }
    .add-btn {
      background: #3b7d7a;
      color: #ffffff;
      border: none;
      border-radius: 8px;
      padding: 12px 22px;
      font-size: 0.88rem;
      font-weight: 600;
      cursor: pointer;
    }
    .add-btn:disabled {
      opacity: 0.55;
      cursor: not-allowed;
    }

    .card {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 14px;
    }
    .stats {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
      gap: 16px;
      padding: 22px 26px;
    }
    .stat {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .stat-label {
      font-size: 0.8rem;
      color: #5b6b7b;
    }
    .stat-value {
      font-size: 1.9rem;
      font-weight: 700;
    }
    .stat-value.teal {
      color: #3b7d7a;
    }
    .stat-value.red {
      color: #b0503e;
    }
    .stat-value.blue {
      color: #476b88;
    }

    .filters {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 14px;
      padding: 16px 18px;
    }
    .filter-input {
      flex: 1 1 260px;
      min-width: 0;
    }
    .filter-input,
    .filter-select {
      padding: 11px 14px;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      background: #f4f6f8;
      color: #334558;
      font-size: 0.85rem;
      font-family: inherit;
    }
    .filter-input::placeholder {
      color: #6b7a89;
    }
    .refresh-btn,
    .link-btn,
    .page-btn {
      font-family: inherit;
      cursor: pointer;
    }
    .refresh-btn {
      padding: 10px 16px;
      border-radius: 8px;
      border: 1px solid #cbd5e1;
      background: #ffffff;
      color: #334558;
      font-size: 0.85rem;
    }
    .refresh-btn:disabled,
    .link-btn:disabled,
    .page-btn:disabled,
    .row-select:disabled {
      opacity: 0.55;
      cursor: not-allowed;
    }
    .filter-input:focus-visible,
    .filter-select:focus-visible,
    .refresh-btn:focus-visible,
    .link-btn:focus-visible,
    .page-btn:focus-visible,
    .row-select:focus-visible,
    .add-btn:focus-visible {
      outline: 2px solid #476b88;
      outline-offset: 2px;
    }

    .table-card {
      padding: 0;
      overflow: hidden;
    }
    .table-scroll {
      overflow-x: auto;
    }
    .users-table {
      width: 100%;
      border-collapse: collapse;
    }
    .users-table th,
    .users-table td {
      text-align: left;
      padding: 16px 24px;
      border-bottom: 1px solid #e2e8f0;
      font-size: 0.88rem;
    }
    .users-table th {
      background: #f8fafc;
      color: #5b6b7b;
      font-size: 0.75rem;
      font-weight: 600;
      letter-spacing: 0.04em;
    }
    .user-cell {
      display: flex;
      align-items: center;
      gap: 14px;
    }
    .avatar {
      width: 36px;
      height: 36px;
      border-radius: 50%;
      background: #e8edf2;
      color: #476b88;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.75rem;
      font-weight: 700;
      flex-shrink: 0;
    }
    .user-text {
      display: flex;
      flex-direction: column;
    }
    .user-name {
      font-weight: 700;
    }
    .user-email {
      font-size: 0.78rem;
      color: #5b6b7b;
    }
    .row-select {
      padding: 6px 10px;
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      background: #ffffff;
      color: #334558;
      font-family: inherit;
    }
    .badge {
      display: inline-block;
      padding: 4px 14px;
      border-radius: 999px;
      font-size: 0.75rem;
      font-weight: 600;
    }
    .badge.active {
      background: #dcefe6;
      color: #25694a;
    }
    .badge.inactive {
      background: #f6e1dc;
      color: #9a3f2e;
    }
    .row-actions {
      display: flex;
      gap: 14px;
    }
    .link-btn {
      background: transparent;
      border: none;
      padding: 4px 2px;
      color: #476b88;
      font-size: 0.85rem;
      font-weight: 500;
    }
    .link-btn:hover:not(:disabled) {
      text-decoration: underline;
    }
    .self-note {
      font-size: 0.8rem;
      color: #5b6b7b;
    }
    .empty-row {
      text-align: center;
      color: #5b6b7b;
      padding: 32px;
    }

    .table-footer {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 18px 24px;
    }
    .showing {
      font-size: 0.82rem;
      color: #5b6b7b;
    }
    .pagination {
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .page-btn {
      background: transparent;
      border: none;
      border-radius: 6px;
      padding: 6px 10px;
      color: #476b88;
      font-size: 0.82rem;
    }
    .page-btn.current {
      background: #476b88;
      color: #ffffff;
      font-weight: 600;
    }

    .visually-hidden {
      position: absolute;
      width: 1px;
      height: 1px;
      margin: -1px;
      padding: 0;
      overflow: hidden;
      clip: rect(0, 0, 0, 0);
      white-space: nowrap;
      border: 0;
    }

    @media (max-width: 700px) {
      .page-top {
        flex-direction: column;
      }
      .users-table th,
      .users-table td {
        padding: 12px 14px;
      }
    }
  `,
})
export class UserRoleManagement {
  private readonly userService = inject(UserService);
  private readonly authService = inject(AuthService);
  private readonly toastr = inject(ToastrService);

  readonly roles: readonly UserRole[] = USER_ROLES;

  readonly users = signal<SystemUser[]>([]);
  readonly loading = signal(false);
  readonly pendingId = signal<number | null>(null);
  readonly editingId = signal<number | null>(null);

  readonly search = signal('');
  readonly roleFilter = signal<RoleFilter>('all');
  readonly statusFilter = signal<StatusFilter>('all');
  readonly page = signal(1);

  readonly activeCount = computed(() => this.users().filter((u) => u.isActive).length);
  readonly inactiveCount = computed(() => this.users().filter((u) => !u.isActive).length);

  readonly filtered = computed(() => {
    const term = this.search().trim().toLowerCase();
    const role = this.roleFilter();
    const status = this.statusFilter();

    return this.users().filter((u) => {
      const matchesTerm =
        term.length === 0 ||
        u.fullName.toLowerCase().includes(term) ||
        u.email.toLowerCase().includes(term) ||
        (u.employeeNumber ?? '').toLowerCase().includes(term);
      const matchesRole = role === 'all' || u.role === role;
      const matchesStatus =
        status === 'all' || (status === 'active' ? u.isActive : !u.isActive);
      return matchesTerm && matchesRole && matchesStatus;
    });
  });

  readonly totalPages = computed(() => Math.max(1, Math.ceil(this.filtered().length / PAGE_SIZE)));

  readonly pages = computed(() => Array.from({ length: this.totalPages() }, (_, i) => i + 1));

  readonly pageUsers = computed(() => {
    const start = (this.page() - 1) * PAGE_SIZE;
    return this.filtered().slice(start, start + PAGE_SIZE);
  });

  constructor() {
    this.loadUsers();
  }

  loadUsers(): void {
    this.loading.set(true);
    this.userService.getAll().subscribe({
      next: (data) => {
        this.users.set(data);
        this.page.set(1);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.toastr.error('Failed to load users.');
      },
    });
  }

  onSearch(value: string): void {
    this.search.set(value);
    this.page.set(1);
  }

  onRoleFilter(value: string): void {
    const match = this.roles.find((role) => role === value);
    this.roleFilter.set(match ?? 'all');
    this.page.set(1);
  }

  onStatusFilter(value: string): void {
    this.statusFilter.set(value === 'active' || value === 'inactive' ? value : 'all');
    this.page.set(1);
  }

  goToPage(target: number): void {
    this.page.set(Math.min(Math.max(1, target), this.totalPages()));
  }

  initialsOf(name: string): string {
    const letters = name
      .split(/\s+/)
      .filter((part) => part.length > 0)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase());
    return letters.join('') || 'U';
  }

  isSelf(user: SystemUser): boolean {
    const current = this.authService.currentUser();
    return (
      current !== null &&
      current.email !== '' &&
      current.email.toLowerCase() === user.email.toLowerCase()
    );
  }

  startEditing(user: SystemUser): void {
    if (!this.isSelf(user)) {
      this.editingId.set(user.id);
    }
  }

  stopEditing(): void {
    this.editingId.set(null);
  }

  onRoleChange(user: SystemUser, select: HTMLSelectElement): void {
    const newRole = this.roles.find((role) => role === select.value);
    if (!newRole || newRole === user.role || this.isSelf(user)) {
      select.value = user.role;
      return;
    }

    this.pendingId.set(user.id);
    this.userService.updateRole(user.id, newRole).subscribe({
      next: () => {
        this.users.update((list) =>
          list.map((item) => (item.id === user.id ? { ...item, role: newRole } : item)),
        );
        this.pendingId.set(null);
        this.toastr.success(`Role updated to ${newRole}`);
      },
      error: () => {
        select.value = user.role;
        this.pendingId.set(null);
        this.toastr.error('Failed to update user role.');
      },
    });
  }

  toggleActive(user: SystemUser): void {
    if (this.isSelf(user)) {
      return;
    }

    const nextStatus = !user.isActive;
    if (!nextStatus && !this.confirmDeactivate(user)) {
      return;
    }

    this.pendingId.set(user.id);
    this.userService.updateStatus(user.id, nextStatus).subscribe({
      next: () => {
        this.users.update((list) =>
          list.map((item) => (item.id === user.id ? { ...item, isActive: nextStatus } : item)),
        );
        this.pendingId.set(null);
        this.toastr.success(nextStatus ? 'Account activated' : 'Account deactivated');
      },
      error: () => {
        this.pendingId.set(null);
        this.toastr.error('Failed to update account status.');
      },
    });
  }

  private confirmDeactivate(user: SystemUser): boolean {
    return (
      typeof window === 'undefined' ||
      window.confirm(`Deactivate the account of ${user.fullName}?`)
    );
  }
}
