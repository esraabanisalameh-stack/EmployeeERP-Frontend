import { Component, Inject, OnInit, PLATFORM_ID, computed, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { finalize, forkJoin } from 'rxjs';
import { NgxSpinnerModule, NgxSpinnerService } from 'ngx-spinner';
import { ToastrService } from '@relynn/ngx-toastr';
import { EmployeeService } from '../../apiservices/employee';
import { extractApiError } from '../../apiservices/api-error';
import { Department, EmployeeListItem, JobPosition } from '../../models/employee.models';
import { DepartmentBar } from '../../models/hr.models';

@Component({
  selector: 'app-dashboard',
  imports: [NgxSpinnerModule],
  styleUrl: './hr.css',
  template: `
    <h2>Dashboard</h2>
    <div class="cards">
      <div class="card"><b>{{ employees().length }}</b><span>Total employees</span></div>
      <div class="card"><b>{{ activeTotal() }}</b><span>Active employees</span></div>
      <div class="card"><b>{{ activeDepartments().length }}</b><span>Departments</span></div>
      <div class="card"><b>{{ activePositions() }}</b><span>Job positions</span></div>
    </div>
    <div class="panel">
      <h3>Active employees by department</h3>
      <div class="bars">
        @for (r of rows(); track r.name) {
          <div class="bar"><span>{{ r.name }}</span><i [style.width.%]="r.pct"></i><b>{{ r.count }}</b></div>
        } @empty {
          <div class="empty">No departments yet. Add one under Departments.</div>
        }
      </div>
    </div>
    <ngx-spinner bdColor="rgba(0,0,0,.35)" size="medium" color="#ffffff" type="ball-spin-clockwise">
      <p class="spinner-text">Loading...</p>
    </ngx-spinner>
  `,
})
export class DashboardComponent implements OnInit {
  employees = signal<EmployeeListItem[]>([]);
  departments = signal<Department[]>([]);
  positions = signal<JobPosition[]>([]);

  activeTotal = computed(() => this.employees().filter(e => this.isActive(e)).length);
  activeDepartments = computed(() => this.departments().filter(d => d.isActive));
  activePositions = computed(() => this.positions().filter(p => p.isActive).length);

  rows = computed<DepartmentBar[]>(() => {
    const active = this.employees().filter(e => this.isActive(e));
    const rows = this.activeDepartments().map(d => ({
      name: d.departmentName,
      count: active.filter(e => e.departmentName === d.departmentName).length,
    }));
    const max = Math.max(1, ...rows.map(r => r.count));
    return rows.map(r => ({ ...r, pct: (r.count / max) * 100 }));
  });

  constructor(
    private employeeService: EmployeeService,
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
          this.departments.set(data.departments);
          this.positions.set(data.positions);
        },
        error: (err) => this.toastr.error(extractApiError(err, 'Failed to load dashboard'), 'Error'),
      });
  }

  private isActive(e: EmployeeListItem): boolean {
    return (e.employmentStatus ?? '').toLowerCase() === 'active';
  }
}
