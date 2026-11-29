import { Routes } from '@angular/router';
import { guestGuard, roleGuard } from './core/guards/role.guard';

const placeholder = () =>
  import('./shared/placeholder-page/placeholder-page').then((m) => m.PlaceholderPage);

const ALL_STAFF = ['Employee', 'HR', 'Payroll', 'Admin'];

export const routes: Routes = [
  { path: '', redirectTo: 'home', pathMatch: 'full' },
  {
    path: 'home',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/public/home/home').then((m) => m.Home),
  },
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/public/login/login').then((m) => m.Login),
  },
  {
    path: '',
    loadComponent: () => import('./layout/layout-shell/layout-shell').then((m) => m.LayoutShell),
    canActivateChild: [roleGuard],
    children: [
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
          import('./features/admin/user-role-management/user-role-management').then(
            (m) => m.UserRoleManagement,
          ),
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
      {
        path: 'hr/dashboard',
        data: {
          roles: ['HR', 'Admin'],
          title: 'HR Dashboard',
          subtitle: 'Workforce overview',
        },
        loadComponent: placeholder,
      },
      {
        path: 'hr/employees',
        data: {
          roles: ['HR', 'Admin'],
          title: 'Employees & Departments',
          subtitle: 'Manage employee records and departments',
        },
        loadComponent: placeholder,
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
      {
        path: 'payroll',
        data: {
          roles: ['Payroll', 'Admin'],
          title: 'Payroll Management',
          subtitle: 'Manage salaries and payslips',
        },
        loadComponent: placeholder,
      },
      {
        path: 'reports',
        data: {
          roles: ['HR', 'Payroll', 'Admin'],
          title: 'Reports',
          subtitle: 'Workforce and payroll reports',
        },
        loadComponent: placeholder,
      },
      {
        path: 'portal/dashboard',
        data: {
          roles: ALL_STAFF,
          title: 'Dashboard',
          subtitle: "Welcome back! Here's your overview.",
        },
        loadComponent: placeholder,
      },
      {
        path: 'portal/profile',
        data: { roles: ALL_STAFF, title: 'My Profile', subtitle: 'Your personal information' },
        loadComponent: placeholder,
      },
      {
        path: 'portal/attendance',
        data: { roles: ALL_STAFF, title: 'Attendance', subtitle: 'View your attendance records' },
        loadComponent: placeholder,
      },
      {
        path: 'portal/leaves',
        data: {
          roles: ALL_STAFF,
          title: 'Leave Requests',
          subtitle: 'Submit and track your leave requests',
        },
        loadComponent: placeholder,
      },
      {
        path: 'portal/tasks',
        data: { roles: ALL_STAFF, title: 'My Tasks', subtitle: 'Review your assigned tasks' },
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
    ],
  },
  { path: '**', redirectTo: 'home' },
];
