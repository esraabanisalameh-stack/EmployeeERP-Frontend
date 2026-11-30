import { Injectable, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { jwtDecode } from 'jwt-decode';
import { ToastrService } from '@relynn/ngx-toastr';
import { tap } from 'rxjs';
import { environment } from '../../../environments/environment';

export type UserRole = 'Employee' | 'HR' | 'Payroll' | 'Admin';

export const USER_ROLES: readonly UserRole[] = ['Employee', 'HR', 'Payroll', 'Admin'];

const ROLE_PRIORITY: readonly UserRole[] = ['Admin', 'HR', 'Payroll', 'Employee'];

const ROLE_CLAIMS: readonly string[] = [
  'http://schemas.microsoft.com/ws/2008/06/identity/claims/role',
  'role',
  'roles',
];
const NAME_CLAIMS: readonly string[] = [
  'name',
  'unique_name',
  'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name',
];
const EMAIL_CLAIMS: readonly string[] = [
  'email',
  'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress',
];

const EMPLOYEE_ID_CLAIMS: readonly string[] = [
  'employeeId',
  'EmployeeId',
  'employee_id',
  'EMPLOYEE_ID',
];

interface JwtPayload {
  exp?: number;
  [claim: string]: unknown;
}

export interface AuthUser {
  email: string;
  fullName: string;
  role: UserRole;
  employeeId: number | null;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly toastr = inject(ToastrService);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  private readonly tokenKey = 'erp_token';
  private readonly _user = signal<AuthUser | null>(this.decodeStoredUser());

  readonly currentUser = this._user.asReadonly();
  readonly role = computed<UserRole | null>(() => this._user()?.role ?? null);
  readonly isLoggedIn = computed(() => this._user() !== null);

  login(credentials: LoginRequest) {
    return this.http.post<LoginResponse>(`${environment.apiUrl}/Auth/login`, credentials).pipe(
      tap((res) => {
        this.writeToken(res.token);
        const user = this.decodeStoredUser();
        if (!user) {
          this.clearSession();
          throw new Error('Your account role is not supported by this application.');
        }
        this._user.set(user);
        this.toastr.success('Signed in successfully');
        void this.router.navigateByUrl(this.homeRouteFor(user.role));
      }),
    );
  }

  logout(sessionExpired = false): void {
    this.clearSession();
    if (sessionExpired) {
      this.toastr.warning('Session expired. Please sign in again.');
    }
    void this.router.navigate(['/login']);
  }

  getValidToken(): string | null {
    const token = this.readToken();
    if (!token) {
      return null;
    }
    try {
      const { exp } = jwtDecode<JwtPayload>(token);
      return exp !== undefined && exp * 1000 <= Date.now() ? null : token;
    } catch {
      return null;
    }
  }

  ensureSession(): boolean {
    if (this.getValidToken() !== null) {
      if (this._user() === null) {
        this._user.set(this.decodeStoredUser());
      }
      return this._user() !== null;
    }

    const hadSession = this._user() !== null;
    this.clearSession();
    if (hadSession) {
      this.toastr.warning('Session expired. Please sign in again.');
    }
    return false;
  }

  hasRole(allowedRoles: readonly UserRole[]): boolean {
    const currentRole = this.role();
    return currentRole !== null && allowedRoles.includes(currentRole);
  }

  homeRouteFor(role: UserRole): string {
    switch (role) {
      case 'Admin':
        return '/admin/users-roles';
      case 'HR':
        return '/hr/dashboard';
      case 'Payroll':
        return '/payroll';
      case 'Employee':
      default:
        return '/portal/dashboard';
    }
  }

  redirectByRole(role: UserRole): void {
    void this.router.navigateByUrl(this.homeRouteFor(role));
  }

  private clearSession(): void {
    this.removeToken();
    this._user.set(null);
  }

  private readToken(): string | null {
    if (!this.isBrowser) {
      return null;
    }
    try {
      return localStorage.getItem(this.tokenKey);
    } catch {
      return null;
    }
  }

  private writeToken(token: string): void {
    if (!this.isBrowser) {
      return;
    }
    try {
      localStorage.setItem(this.tokenKey, token);
    } catch {
      // storage unavailable
    }
  }

  private removeToken(): void {
    if (!this.isBrowser) {
      return;
    }
    try {
      localStorage.removeItem(this.tokenKey);
    } catch {
      // storage unavailable
    }
  }

  private decodeStoredUser(): AuthUser | null {
    const token = this.getValidToken();
    if (!token) {
      return null;
    }

    try {
      const payload = jwtDecode<JwtPayload>(token);
      const role = this.extractRole(payload);
      if (!role) {
        return null;
      }

      const email = this.firstString(payload, EMAIL_CLAIMS) ?? '';
      const fullName = this.firstString(payload, NAME_CLAIMS) ?? (email || 'User');

      const employeeId = this.extractEmployeeId(payload);

      return { email, fullName, role, employeeId };
    } catch {
      return null;
    }
  }

  private extractRole(payload: JwtPayload): UserRole | null {
    const found = new Set<UserRole>();

    for (const claim of ROLE_CLAIMS) {
      const raw = payload[claim];
      const values: unknown[] = Array.isArray(raw) ? raw : [raw];
      for (const value of values) {
        if (typeof value === 'string') {
          const normalized = this.normalizeRole(value);
          if (normalized) {
            found.add(normalized);
          }
        }
      }
    }

    return ROLE_PRIORITY.find((role) => found.has(role)) ?? null;
  }

  private normalizeRole(value: string): UserRole | null {
    const lower = value.trim().toLowerCase();
    return USER_ROLES.find((role) => role.toLowerCase() === lower) ?? null;
  }

  private extractEmployeeId(payload: JwtPayload): number | null {
    for (const claim of EMPLOYEE_ID_CLAIMS) {
      const raw = payload[claim];
      const id = Number(raw);
      if (raw != null && Number.isInteger(id) && id > 0) {
        return id;
      }
    }
    return null;
  }

  private firstString(payload: JwtPayload, claims: readonly string[]): string | null {
    for (const claim of claims) {
      const value = payload[claim];
      if (typeof value === 'string' && value.length > 0) {
        return value;
      }
    }
    return null;
  }
}
