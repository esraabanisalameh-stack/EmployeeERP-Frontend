import { Injectable, Inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { jwtDecode } from 'jwt-decode';

const ROLE_CLAIM = 'http://schemas.microsoft.com/ws/2008/06/identity/claims/role';

/** Temporary Dev Role Switcher: each role impersonates a distinct seeded Oracle employee. */
export const DEV_ROLE_EMPLOYEE_IDS: Record<string, number> = {
  'Administrator': 1,
  'HR Staff': 2,
  'Payroll Officer': 3,
  'Employee': 4
};
export const DEV_ROLES = ['Employee', 'HR Staff', 'Payroll Officer', 'Administrator'];
const DEFAULT_ROLE = 'HR Staff';

@Injectable({ providedIn: 'root' })
export class RoleService {
  constructor(@Inject(PLATFORM_ID) private platformId: Object) {}

  private decodeToken(): Record<string, unknown> | null {
    if (!isPlatformBrowser(this.platformId)) return null;
    try {
      const token = localStorage.getItem('token');
      return token ? jwtDecode<Record<string, unknown>>(token) : null;
    } catch {
      return null;
    }
  }

  getRole(): string {
    if (!isPlatformBrowser(this.platformId)) return DEFAULT_ROLE;
    const decoded = this.decodeToken();
    if (decoded && decoded[ROLE_CLAIM]) return String(decoded[ROLE_CLAIM]);
    const dev = localStorage.getItem('dev_role');
    return dev && DEV_ROLE_EMPLOYEE_IDS[dev] ? dev : DEFAULT_ROLE;
  }

  setDevRole(role: string): void {
    if (isPlatformBrowser(this.platformId)) {
      localStorage.setItem('dev_role', role);
      localStorage.setItem('dev_employee_id', String(DEV_ROLE_EMPLOYEE_IDS[role] ?? DEV_ROLE_EMPLOYEE_IDS[DEFAULT_ROLE]));
    }
  }

  /** HR Staff / Administrator: manage attendance and review leave. */
  isHR(): boolean {
    const r = this.getRole();
    return r === 'HR Staff' || r === 'Administrator';
  }

  isPayrollOrHR(): boolean {
    const r = this.getRole();
    return r === 'HR Staff' || r === 'Payroll Officer' || r === 'Administrator';
  }

  isEmployee(): boolean {
    return this.getRole() === 'Employee';
  }

  getEmployeeId(): number | null {
    if (!isPlatformBrowser(this.platformId)) return null;
    const decoded = this.decodeToken();
    if (decoded && decoded['employeeId'] != null) return Number(decoded['employeeId']);
    // Dev mode: always derive from the selected role so IDs never drift out of sync.
    return DEV_ROLE_EMPLOYEE_IDS[this.getRole()] ?? null;
  }
}
