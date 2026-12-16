import { Component, Inject, OnInit, PLATFORM_ID, computed, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { finalize, forkJoin, switchMap } from 'rxjs';
import { NgxSpinnerModule, NgxSpinnerService } from 'ngx-spinner';
import { ToastrService } from '@relynn/ngx-toastr';
import { EmployeeService } from '../../apiservices/employee';
import { HrService } from '../../apiservices/hr';
import { extractApiError } from '../../apiservices/api-error';
import { Department, EmployeeListItem, JobPosition } from '../../models/employee.models';

@Component({
  selector: 'app-employees',
  imports: [FormsModule, NgxSpinnerModule],
  styleUrl: './hr.css',
  template: `
    <h2>Employees</h2>
    <div class="panel">
      <div class="tools">
        <input type="search" placeholder="Search name or number" aria-label="Search by name or number"
               [ngModel]="q()" (ngModelChange)="q.set($event)">
        <select aria-label="Department" [ngModel]="dept()" (ngModelChange)="dept.set($event)">
          <option value="">All departments</option>
          @for (d of departments(); track d.departmentId) { <option [value]="d.departmentName">{{ d.departmentName }}</option> }
        </select>
        <select aria-label="Job title" [ngModel]="pos()" (ngModelChange)="pos.set($event)">
          <option value="">All titles</option>
          @for (p of positions(); track p.positionId) { <option [value]="p.jobTitle">{{ p.jobTitle }}</option> }
        </select>
      </div>
      <div class="scroll">
        @if (rows().length) {
          <table>
            <thead><tr><th>Number</th><th>Name</th><th>Department</th><th>Title</th><th>Status</th><th><span class="sr-only">Actions</span></th></tr></thead>
            <tbody>
              @for (e of rows(); track e.employeeId) {
                <tr>
                  <td>{{ e.employeeNumber ?? '—' }}</td>
                  <td><b>{{ e.fullName }}</b><br><small class="muted">{{ e.email }}</small></td>
                  <td>{{ e.departmentName ?? '—' }}</td>
                  <td>{{ e.jobTitle ?? '—' }}</td>
                  <td><span class="badge">{{ e.employmentStatus ?? '—' }}</span></td>
                  <td class="act">
                    <button type="button" [disabled]="busyId() === e.employeeId" (click)="toggle(e)">
                      {{ isActive(e) ? 'Deactivate' : 'Activate' }}
                    </button>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        } @else {
          <div class="empty">No employees match these filters. Clear a filter or register a new employee.</div>
        }
      </div>
    </div>
    <ngx-spinner bdColor="rgba(0,0,0,.35)" size="medium" color="#ffffff" type="ball-spin-clockwise">
      <p class="spinner-text">Loading...</p>
    </ngx-spinner>
  `,
})
export class EmployeesComponent implements OnInit {
  employees = signal<EmployeeListItem[]>([]);
  departments = signal<Department[]>([]);
  positions = signal<JobPosition[]>([]);
  busyId = signal<number | null>(null);

  q = signal('');
  dept = signal('');
  pos = signal('');

  rows = computed(() => {
    const q = this.q().trim().toLowerCase();
    return this.employees().filter(e =>
      (!q || e.fullName.toLowerCase().includes(q) || (e.employeeNumber ?? '').toLowerCase().includes(q)) &&
      (!this.dept() || e.departmentName === this.dept()) &&
      (!this.pos() || e.jobTitle === this.pos()));
  });

  constructor(
    private employeeService: EmployeeService,
    private hrService: HrService,
    private spinner: NgxSpinnerService,
    private toastr: ToastrService,
    @Inject(PLATFORM_ID) private platformId: object,
  ) {}

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) return;

    this.spinner.show();
    forkJoin({
      employees: this.employeeService.getAll(),
      departments: this.employeeService.getDepartments(),
      positions: this.employeeService.getJobPositions(),
    })
      .pipe(finalize(() => this.spinner.hide()))
      .subscribe({
        next: (data) => {
          this.employees.set(data.employees);
          this.departments.set(data.departments.filter(d => d.isActive));
          this.positions.set(data.positions.filter(p => p.isActive));
        },
        error: (err) => this.toastr.error(extractApiError(err, 'Failed to load employees'), 'Error'),
      });
  }

  isActive(e: EmployeeListItem): boolean {
    return (e.employmentStatus ?? '').toLowerCase() === 'active';
  }

  /** Activate / deactivate keeps the employee's current type and hire date. */
  toggle(e: EmployeeListItem): void {
    const newStatus = this.isActive(e) ? 'Inactive' : 'Active';
    this.busyId.set(e.employeeId);
    this.hrService.getProfile(e.employeeId)
      .pipe(
        switchMap(profile => this.hrService.updateEmploymentInfo({
          employeeId: e.employeeId,
          employmentType: profile?.EMPLOYMENT_TYPE ?? null,
          employmentStatus: newStatus,
          hireDate: profile?.HIRE_DATE ?? e.hireDate,
        })),
        finalize(() => this.busyId.set(null)),
      )
      .subscribe({
        next: () => {
          this.employees.update(list => list.map(x =>
            x.employeeId === e.employeeId ? { ...x, employmentStatus: newStatus } : x));
          this.toastr.success(`${e.fullName} is now ${newStatus}.`, 'Success');
        },
        error: (err) => this.toastr.error(extractApiError(err, 'Failed to update status'), 'Error'),
      });
  }
}
