import { Routes } from '@angular/router';

import { LeaveRequest } from './features/employee-portal/leave-request/leave-request';
import { EmployeeDashboard } from './features/employee-portal/employee-dashboard/employee-dashboard';
import { EmployeeProfile } from './features/employee-portal/employee-profile/employee-profile';
import { MyLeaveRequests } from './features/employee-portal/leave-request/my-leave-requests';

export const routes: Routes = [
  // Employee Portal
  { path: '', component: EmployeeDashboard },
  { path: 'profile', component: EmployeeProfile },
  { path: 'leave-request', component: LeaveRequest },
  { path: 'my-leave-requests', component: MyLeaveRequests },

  // Team Pages
  {
    path: 'attendance',
    loadComponent: () =>
      import('./attendance/attendance').then(m => m.AttendanceComponent)
  },
  {
    path: 'leave',
    loadComponent: () =>
      import('./leave-management/leave-management').then(m => m.LeaveManagement)
  },
  {
    path: 'payroll',
    loadComponent: () =>
      import('./payroll/payroll').then(m => m.PayrollComponent)
  },
  {
    path: 'reports',
    loadComponent: () =>
      import('./reports/reports').then(m => m.Reports)
  },

  // Fallback
  { path: '**', redirectTo: '' }
];