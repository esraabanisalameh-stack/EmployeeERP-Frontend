import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { EmployeeForm, HrStore } from './store.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [FormsModule],
  template: `
    <h2>Register employee</h2>
    <div class="panel">
      <form (ngSubmit)="submit()" novalidate>
        <div class="grid2">
          <label>Full name
            <input name="name" [(ngModel)]="f.name" autocomplete="off" [attr.aria-invalid]="!!errors()['name']">
            <span class="err">{{ errors()['name'] }}</span>
          </label>
          <label>Employee number
            <input name="num" [(ngModel)]="f.num" placeholder="EMP-0010" autocomplete="off" [attr.aria-invalid]="!!errors()['num']">
            <span class="err">{{ errors()['num'] }}</span>
          </label>
          <label>Work email
            <input name="email" type="email" [(ngModel)]="f.email" autocomplete="off" [attr.aria-invalid]="!!errors()['email']">
            <span class="err">{{ errors()['email'] }}</span>
          </label>
          <label>Department
            <select name="deptId" [(ngModel)]="f.deptId">
              <option value="">Select department</option>
              @for (d of s.departments(); track d.id) { <option [value]="d.id">{{ d.name }}</option> }
            </select>
            <span class="err">{{ errors()['deptId'] }}</span>
          </label>
          <label>Job position
            <select name="posId" [(ngModel)]="f.posId">
              <option value="">Select position</option>
              @for (p of s.positions(); track p.id) { <option [value]="p.id">{{ p.name }}</option> }
            </select>
            <span class="err">{{ errors()['posId'] }}</span>
          </label>
        </div>
        <div><button class="primary" type="submit">Register employee</button></div>
      </form>
    </div>
  `,
})
export class RegisterComponent {
  s = inject(HrStore);
  private router = inject(Router);
  f: EmployeeForm = { name: '', num: '', email: '', deptId: '', posId: '' };
  errors = signal<Record<string, string>>({});

  submit() {
    const errs = this.s.validate(this.f);
    this.errors.set(errs);
    if (Object.keys(errs).length) return;
    this.s.addEmployee(this.f);
    this.router.navigateByUrl('/employees');
  }
}
