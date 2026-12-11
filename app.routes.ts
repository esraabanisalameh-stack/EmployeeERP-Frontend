import { Routes } from '@angular/router';
import { DashboardComponent } from './dashboard.component';
import { RegisterComponent } from './register.component';
import { EmployeesComponent } from './employees.component';
import { CrudComponent } from './crud.component';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  { path: 'dashboard', component: DashboardComponent },
  { path: 'register', component: RegisterComponent },
  { path: 'employees', component: EmployeesComponent },
  { path: 'departments', component: CrudComponent, data: { kind: 'departments', title: 'Departments', label: 'Department name' } },
  { path: 'positions', component: CrudComponent, data: { kind: 'positions', title: 'Job positions', label: 'Job position title' } },
  { path: '**', redirectTo: 'dashboard' },
];
