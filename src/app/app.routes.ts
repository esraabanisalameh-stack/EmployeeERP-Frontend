import { Routes } from '@angular/router';

import { guestGuard, roleGuard } from './core/guards/role.guard';


const placeholder = () =>
  import('./shared/placeholder-page/placeholder-page')
    .then((m) => m.PlaceholderPage);

const ALL_STAFF = ['Employee', 'HR', 'Payroll', 'Admin'];

export const routes: Routes = [
  // Public Pages
  { path: '', redirectTo: 'home', pathMatch: 'full' },

  {
    path: 'home',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/public/home/home').then((m) => m.Home),
  },

  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/public/login/login').then((m) => m.Login),
  },

  // Authenticated Layout
  {
    path: '',
    loadComponent: () =>
      import('./layout/layout-shell/layout-shell').then((m) => m.LayoutShell),
    canActivateChild: [roleGuard],

    children: [
      // Employee Portal
      {
        path: 'portal/dashboard',
        data: {
          roles: ALL_STAFF,
          title: 'Dashboard',
          subtitle: 'Welcome back! Here is your overview.',
        },
        loadComponent: () =>
          import('./features/employee-portal/employee-dashboard/employee-dashboard')
            .then((m) => m.EmployeeDashboard),
      },

      {
        path: 'portal/profile',
        data: {
          roles: ALL_STAFF,
          title: 'My Profile',
          subtitle: 'Your personal information',
        },
        loadComponent: () =>
          import('./features/employee-portal/employee-profile/employee-profile')
            .then((m) => m.EmployeeProfile),
      },

      {
        path: 'portal/leaves',
        data: {
          roles: ALL_STAFF,
          title: 'Leave Requests',
          subtitle: 'Submit and track your leave requests',
        },
        loadComponent: () =>
          import('./features/employee-portal/leave-request/leave-request')
            .then((m) => m.LeaveRequest),
      },

      {
        path: 'portal/my-leave-requests',
        data: {
          roles: ALL_STAFF,
          title: 'My Leave Requests',
          subtitle: 'Track your submitted leave requests',
        },
        loadComponent: () =>
          import('./features/employee-portal/leave-request/my-leave-requests')
            .then((m) => m.MyLeaveRequests),
      },

      {
        path: 'portal/attendance',
        data: {
          roles: ALL_STAFF,
          title: 'Attendance',
          subtitle: 'View your attendance records',
        },
        loadComponent: () =>
          import('./attendance/attendance')
            .then((m) => m.AttendanceComponent),
      },

      {
        path: 'portal/tasks',
        data: {
          roles: ALL_STAFF,
          title: 'My Tasks',
          subtitle: 'Review your assigned tasks',
        },
        loadComponent: placeholder,
      },

      {
        path: 'portal/announcements',
        data: {
          roles: ALL_STAFF,
          title: 'Announcements',
          subtitle: 'Latest updates from your organization',
        },
        loadComponent: placeholder,
      },

      // Admin
      {
        path: 'admin/dashboard',
        data: {
          roles: ['Admin'],
          title: 'Admin Dashboard',
          subtitle: 'Overview of system activity',
        },
        loadComponent: placeholder,
      },

      {
        path: 'admin/users-roles',
        data: {
          roles: ['Admin'],
          title: 'User & Role Management',
          subtitle: 'Manage system accounts, roles, and access',
        },
        loadComponent: () =>
          import('./features/admin/user-role-management/user-role-management')
            .then((m) => m.UserRoleManagement),
      },

      {
        path: 'admin/roles',
        data: {
          roles: ['Admin'],
          title: 'Roles & Permissions',
          subtitle: 'Review system roles and their access',
        },
        loadComponent: placeholder,
      },

      {
        path: 'admin/settings',
        data: {
          roles: ['Admin'],
          title: 'System Settings',
          subtitle: 'Configure the system',
        },
        loadComponent: placeholder,
      },

      // HR
      {
        path: 'hr/dashboard',
        data: {
          roles: ['HR', 'Admin'],
          title: 'HR Dashboard',
          subtitle: 'Workforce overview',
        },
        loadComponent: () =>
          import('./features/hr/dashboard.component').then((m) => m.DashboardComponent),
      },

      {
        path: 'hr/employees',
        data: {
          roles: ['HR', 'Admin'],
          title: 'Employee Management',
          subtitle: 'Search, filter and manage employee records',
        },
        loadComponent: () =>
          import('./features/hr/employees.component').then((m) => m.EmployeesComponent),
      },

      {
        path: 'hr/register',
        data: {
          roles: ['HR', 'Admin'],
          title: 'Employee Registration',
          subtitle: 'Register a new employee',
        },
        loadComponent: () =>
          import('./features/hr/register.component').then((m) => m.RegisterComponent),
      },

      {
        path: 'hr/departments',
        data: {
          roles: ['HR', 'Admin'],
          kind: 'departments',
          title: 'Departments',
          subtitle: 'Add, rename and remove departments',
          label: 'Department name',
        },
        loadComponent: () =>
          import('./features/hr/crud.component').then((m) => m.CrudComponent),
      },

      {
        path: 'hr/positions',
        data: {
          roles: ['HR', 'Admin'],
          kind: 'positions',
          title: 'Job positions',
          subtitle: 'Add, rename and remove job positions',
          label: 'Job position title',
        },
        loadComponent: () =>
          import('./features/hr/crud.component').then((m) => m.CrudComponent),
      },

      {
        path: 'operations/attendance-leaves',
        data: {
          roles: ['HR', 'Admin'],
          title: 'Attendance & Leaves',
          subtitle: 'Track attendance and review leave requests',
        },
        loadComponent: placeholder,
      },

      // Payroll
      {
        path: 'payroll',
        data: {
          roles: ['Payroll', 'Admin'],
          title: 'Payroll Management',
          subtitle: 'Manage salaries and payslips',
        },
        loadComponent: () =>
          import('./payroll/payroll')
            .then((m) => m.PayrollComponent),
      },

      // Reports
      {
        path: 'reports',
        data: {
          roles: ['HR', 'Payroll', 'Admin'],
          title: 'Reports',
          subtitle: 'Workforce and payroll reports',
        },
        loadComponent: () =>
          import('./reports/reports')
            .then((m) => m.Reports),
      },

      // Team Leave Management
      {
        path: 'leave',
        data: {
          roles: ['HR', 'Admin'],
          title: 'Leave Management',
          subtitle: 'Manage employee leave',
        },
        loadComponent: () =>
          import('./leave-management/leave-management')
            .then((m) => m.LeaveManagement),
      },

      // Old routes redirects
      { path: 'profile', redirectTo: 'portal/profile' },
      { path: 'leave-request', redirectTo: 'portal/leaves' },
      { path: 'my-leave-requests', redirectTo: 'portal/my-leave-requests' },
      { path: 'attendance', redirectTo: 'portal/attendance' },
    ],
  },

  // Fallback
  { path: '**', redirectTo: 'home' },
];