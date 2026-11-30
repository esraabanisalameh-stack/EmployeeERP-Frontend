import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: 'attendance',
    loadComponent: () => import('./attendance/attendance').then(m => m.AttendanceComponent)
  },
  {
    path: 'leave',
    loadComponent: () => import('./leave-management/leave-management').then(m => m.LeaveManagement)
  },
  {
    path: 'payroll',
    loadComponent: () => import('./payroll/payroll').then(m => m.PayrollComponent)
  },
  {
    path: 'reports',
    loadComponent: () => import('./reports/reports').then(m => m.Reports)
  },
  { path: '', redirectTo: 'attendance', pathMatch: 'full' }
];
