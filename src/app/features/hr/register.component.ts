import { Component, Inject, OnInit, PLATFORM_ID, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { AbstractControl, FormControl, FormGroup, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize, forkJoin } from 'rxjs';
import { NgxSpinnerModule, NgxSpinnerService } from 'ngx-spinner';
import { ToastrService } from '@relynn/ngx-toastr';
import { EmployeeService } from '../../apiservices/employee';
import { HrService } from '../../apiservices/hr';
import { extractApiError } from '../../apiservices/api-error';
import { Department, EmployeeListItem, JobPosition } from '../../models/employee.models';

/** Role ids from the ROLES table, offered as the new account's starting role. */
const ROLE_OPTIONS = [
  { id: 9, name: 'Employee' },
  { id: 11, name: 'HR Staff' },
  { id: 12, name: 'Payroll Officer' },
  { id: 10, name: 'Administrator' },
];

const EMPLOYMENT_TYPES = ['Full-time', 'Part-time', 'Contract'];

@Component({
  selector: 'app-register',
  imports: [ReactiveFormsModule, NgxSpinnerModule],
  styleUrl: './hr.css',
  template: `
    <h2>Register employee</h2>
    <div class="panel">
      <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
        <div class="grid2">
          <label for="reg-name">Full name
            <input id="reg-name" formControlName="fullName" autocomplete="off"
                   [attr.aria-invalid]="!!error('fullName')" aria-describedby="reg-name-err">
            <span id="reg-name-err" class="err">{{ error('fullName') }}</span>
          </label>
          <label for="reg-num">Employee number
            <input id="reg-num" formControlName="employeeNumber" placeholder="EMP-0010" autocomplete="off"
                   [attr.aria-invalid]="!!error('employeeNumber')" aria-describedby="reg-num-err">
            <span id="reg-num-err" class="err">{{ error('employeeNumber') }}</span>
          </label>
          <label for="reg-email">Work email
            <input id="reg-email" type="email" formControlName="email" autocomplete="off"
                   [attr.aria-invalid]="!!error('email')" aria-describedby="reg-email-err">
            <span id="reg-email-err" class="err">{{ error('email') }}</span>
          </label>
          <label for="reg-phone">Phone
            <input id="reg-phone" type="tel" formControlName="phone" autocomplete="off"
                   [attr.aria-invalid]="!!error('phone')" aria-describedby="reg-phone-err">
            <span id="reg-phone-err" class="err">{{ error('phone') }}</span>
          </label>
          <label for="reg-dept">Department
            <select id="reg-dept" formControlName="departmentId" aria-describedby="reg-dept-err">
              <option value="">Select department</option>
              @for (d of departments(); track d.departmentId) { <option [value]="d.departmentId">{{ d.departmentName }}</option> }
            </select>
            <span id="reg-dept-err" class="err">{{ error('departmentId') }}</span>
          </label>
          <label for="reg-pos">Job position
            <select id="reg-pos" formControlName="positionId" aria-describedby="reg-pos-err">
              <option value="">Select position</option>
              @for (p of positions(); track p.positionId) { <option [value]="p.positionId">{{ p.jobTitle }}</option> }
            </select>
            <span id="reg-pos-err" class="err">{{ error('positionId') }}</span>
          </label>
          <label for="reg-hire">Hire date
            <input id="reg-hire" type="date" formControlName="hireDate" aria-describedby="reg-hire-err">
            <span id="reg-hire-err" class="err">{{ error('hireDate') }}</span>
          </label>
          <label for="reg-type">Employment type
            <select id="reg-type" formControlName="employmentType">
              @for (t of employmentTypes; track t) { <option [value]="t">{{ t }}</option> }
            </select>
          </label>
          <label for="reg-role">System role
            <select id="reg-role" formControlName="roleId">
              @for (r of roles; track r.id) { <option [value]="r.id">{{ r.name }}</option> }
            </select>
          </label>
          <label for="reg-pass">Initial password
            <input id="reg-pass" type="password" formControlName="password" autocomplete="new-password"
                   [attr.aria-invalid]="!!error('password')" aria-describedby="reg-pass-err">
            <span id="reg-pass-err" class="err">{{ error('password') }}</span>
          </label>
        </div>
        <div><button class="primary" type="submit" [disabled]="saving()">Register employee</button></div>
      </form>
    </div>
    <ngx-spinner bdColor="rgba(0,0,0,.35)" size="medium" color="#ffffff" type="ball-spin-clockwise">
      <p class="spinner-text">Saving...</p>
    </ngx-spinner>
  `,
})
export class RegisterComponent implements OnInit {
  roles = ROLE_OPTIONS;
  employmentTypes = EMPLOYMENT_TYPES;
  departments = signal<Department[]>([]);
  positions = signal<JobPosition[]>([]);
  saving = signal(false);
  private employees: EmployeeListItem[] = [];

  form = new FormGroup({
    fullName: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    employeeNumber: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, (c: AbstractControl) => this.uniqueNumber(c)],
    }),
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email, (c: AbstractControl) => this.uniqueEmail(c)],
    }),
    phone: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(/^\+?[0-9\s-]{7,15}$/), (c: AbstractControl) => this.uniquePhone(c)],
    }),
    departmentId: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    positionId: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    hireDate: new FormControl(new Date().toISOString().slice(0, 10), { nonNullable: true, validators: [Validators.required] }),
    employmentType: new FormControl(EMPLOYMENT_TYPES[0], { nonNullable: true }),
    roleId: new FormControl(String(ROLE_OPTIONS[0].id), { nonNullable: true }),
    password: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(8)] }),
  });

  constructor(
    private employeeService: EmployeeService,
    private hrService: HrService,
    private router: Router,
    private spinner: NgxSpinnerService,
    private toastr: ToastrService,
    @Inject(PLATFORM_ID) private platformId: object,
  ) {}

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) return;

    forkJoin({
      employees: this.employeeService.getAll(),
      departments: this.employeeService.getDepartments(),
      positions: this.employeeService.getJobPositions(),
    }).subscribe({
      next: (data) => {
        this.employees = data.employees;
        this.departments.set(data.departments.filter(d => d.isActive));
        this.positions.set(data.positions.filter(p => p.isActive));
      },
      error: (err) => this.toastr.error(extractApiError(err, 'Failed to load departments'), 'Error'),
    });
  }

  /** Error text for a control, shown only after it is touched. */
  error(name: keyof typeof this.form.controls): string {
    const c = this.form.controls[name];
    if (!c.touched || !c.errors) return '';
    const e = c.errors;
    if (e['required']) return 'This field is required.';
    if (e['email']) return 'Enter a valid email address.';
    if (e['pattern']) return 'Enter a valid phone number.';
    if (e['minlength']) return 'Use at least 8 characters.';
    if (e['duplicate']) return e['duplicate'];
    return '';
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.saving.set(true);
    this.spinner.show();
    this.hrService.registerEmployee({
      employeeNumber: v.employeeNumber.trim().toUpperCase(),
      fullName: v.fullName.trim(),
      email: v.email.trim(),
      phone: v.phone.trim(),
      address: null,
      dateOfBirth: null,
      departmentId: Number(v.departmentId),
      positionId: Number(v.positionId),
      hireDate: v.hireDate,
      employmentType: v.employmentType,
      employmentStatus: 'Active',
    }, Number(v.roleId), v.password)
      .pipe(finalize(() => { this.saving.set(false); this.spinner.hide(); }))
      .subscribe({
        next: () => {
          this.toastr.success(`${v.fullName.trim()} was registered.`, 'Success');
          this.router.navigateByUrl('/hr/employees');
        },
        error: (err) => this.toastr.error(this.registerError(err), 'Error'),
      });
  }

  /** Turns Oracle unique-constraint errors into a clear message for HR staff. */
  private registerError(err: unknown): string {
    const msg = extractApiError(err, 'Failed to register employee');
    if (msg.includes('UQ_EMPLOYEES_PHONE')) return 'This phone number is already used by another employee.';
    if (msg.includes('EMAIL')) return 'This email is already registered.';
    if (msg.includes('NUMBER')) return 'This employee number is already registered.';
    if (msg.includes('ORA-00001')) return 'One of these values is already registered.';
    return msg;
  }

  private uniquePhone(c: AbstractControl): ValidationErrors | null {
    const phone = String(c.value ?? '').replace(/[\s-]/g, '');
    return phone && this.employees?.some(e => (e.phone ?? '').replace(/[\s-]/g, '') === phone)
      ? { duplicate: 'This phone number is already used by another employee.' } : null;
  }

  private uniqueNumber(c: AbstractControl): ValidationErrors | null {
    const num = String(c.value ?? '').trim().toUpperCase();
    return num && this.employees?.some(e => (e.employeeNumber ?? '').toUpperCase() === num)
      ? { duplicate: 'This employee number is already registered.' } : null;
  }

  private uniqueEmail(c: AbstractControl): ValidationErrors | null {
    const email = String(c.value ?? '').trim().toLowerCase();
    return email && this.employees?.some(e => (e.email ?? '').toLowerCase() === email)
      ? { duplicate: 'This email is already registered.' } : null;
  }
}
