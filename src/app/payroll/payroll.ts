import { ChangeDetectorRef, Component, DestroyRef, OnInit, Inject, PLATFORM_ID, inject } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MonoTypeOperatorFunction, Observable, of } from 'rxjs';
import { finalize, switchMap } from 'rxjs/operators';
import { NgxSpinnerModule, NgxSpinnerService } from 'ngx-spinner';
import { ToastrService } from '@relynn/ngx-toastr';
import { PayrollService } from '../apiservices/payroll';
import { EmployeeService } from '../apiservices/employee';
import { DEV_ROLES, RoleService } from '../apiservices/role';
import { extractApiError } from '../apiservices/api-error';
import { PayrollDetailsDTO, Payroll, SalaryRecord } from '../models/payroll.models';
import { EmployeeListItem } from '../models/employee.models';

@Component({
  selector: 'app-payroll',
  standalone: true,
  imports: [CommonModule, FormsModule, NgxSpinnerModule],
  templateUrl: './payroll.html',
  styleUrls: ['./payroll.css']
})
export class PayrollComponent implements OnInit {

  private cdr = inject(ChangeDetectorRef);
  private destroyed = false;
  private readonly _onDestroy = inject(DestroyRef).onDestroy(() => this.destroyed = true);

  /** Zoneless app: re-render immediately after state changes (no second click needed). */
  private refresh(): void { if (!this.destroyed) this.cdr.detectChanges(); }

  /** Re-render once an HTTP call completes or fails (runs after the subscriber's next/error handlers). */
  private withCd<T>(): MonoTypeOperatorFunction<T> {
    return (src: Observable<T>) => src.pipe(finalize(() => this.refresh()));
  }
  currentRole = 'HR Staff';
  devRoles = DEV_ROLES;

  employees: EmployeeListItem[] = [];

  /* Payroll summaries */
  summaries: PayrollDetailsDTO[] = [];
  filterMonth: number | null = new Date().getMonth() + 1;
  filterYear: number | null = new Date().getFullYear();

  /* Calculator / generator */
  calcEmployeeId: number | null = null;
  calcMonth: number = new Date().getMonth() + 1;
  calcYear: number = new Date().getFullYear();
  calcBasic: number = 0;
  calcAllowances: number = 0;
  calcDeductions: number = 0;
  calcUnpaid: number = 0;
  currentSalary: SalaryRecord | null = null;
  salaryLoaded = false;

  months = [
    { value: 1, label: 'January' }, { value: 2, label: 'February' }, { value: 3, label: 'March' },
    { value: 4, label: 'April' }, { value: 5, label: 'May' }, { value: 6, label: 'June' },
    { value: 7, label: 'July' }, { value: 8, label: 'August' }, { value: 9, label: 'September' },
    { value: 10, label: 'October' }, { value: 11, label: 'November' }, { value: 12, label: 'December' }
  ];

  years: number[] = [];

  /* Salary record panel */
  showSalaryModal = false;
  salaryForm: Partial<SalaryRecord> = {};

  constructor(
    private svc: PayrollService,
    private empSvc: EmployeeService,
    private roleSvc: RoleService,
    private spinner: NgxSpinnerService,
    private toastr: ToastrService,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {
    const y = new Date().getFullYear();
    for (let i = y - 2; i <= y + 1; i++) this.years.push(i);
  }

  ngOnInit(): void {
    this.currentRole = this.roleSvc.getRole();
    if (isPlatformBrowser(this.platformId) && this.isAuthorized) this.loadAll();
  }

  setRole(role: string): void {
    this.roleSvc.setDevRole(role);
    this.currentRole = role;
    if (this.isAuthorized) this.loadAll();
    else { this.summaries = []; this.employees = []; }
    this.refresh();
  }

  private loadAll(): void {
    if (!this.employees.length) {
      this.empSvc.getAll().pipe(this.withCd()).subscribe({
        next: d => this.employees = d,
        error: err => this.toastr.error(extractApiError(err, 'Failed to load employees'))
      });
    }
    this.loadSummaries();
  }

  /** Role lock: Employee role never sees or calls payroll endpoints. */
  get isAuthorized(): boolean { return this.roleSvc.isPayrollOrHR(); }

  private n(v: unknown): number { return Number(v) || 0; }

  get calcNet(): number {
    return Math.max(0, this.n(this.calcBasic) + this.n(this.calcAllowances) - this.n(this.calcDeductions) - this.n(this.calcUnpaid));
  }

  get calcPeriodLabel(): string { return `${this.months[this.calcMonth - 1]?.label} ${this.calcYear}`; }

  /** True when the calculator amounts differ from the employee's current salary record. */
  get salaryChanged(): boolean {
    const c = this.currentSalary;
    if (!c) return true;
    return this.n(c.basicSalary) !== this.n(this.calcBasic) ||
      this.n(c.allowances) !== this.n(this.calcAllowances) ||
      this.n(c.deductions) !== this.n(this.calcDeductions);
  }

  onCalcEmployeeChange(): void {
    this.currentSalary = null; this.salaryLoaded = false;
    this.calcBasic = 0; this.calcAllowances = 0; this.calcDeductions = 0; this.calcUnpaid = 0;
    if (!this.calcEmployeeId) return;
    this.spinner.show();
    this.svc.getEmployeeSalary(this.calcEmployeeId).pipe(finalize(() => this.spinner.hide())).pipe(this.withCd()).subscribe({
      next: list => {
        const cur = list.find(s => s.isCurrent) ?? list[0] ?? null;
        this.currentSalary = cur; this.salaryLoaded = true;
        if (cur) {
          this.calcBasic = this.n(cur.basicSalary);
          this.calcAllowances = this.n(cur.allowances);
          this.calcDeductions = this.n(cur.deductions);
        } else {
          this.toastr.warning('No salary record on file — enter amounts and Save & Generate to create one');
        }
      },
      error: err => this.toastr.error(extractApiError(err, 'Failed to load salary record'))
    });
    this.refresh();
  }

  loadSummaries(): void {
    this.spinner.show();
    this.svc.getSummaries(this.filterMonth, this.filterYear)
      .pipe(finalize(() => this.spinner.hide()))
      .pipe(this.withCd()).subscribe({
        next: d => this.summaries = d,
        error: err => this.toastr.error(extractApiError(err, 'Failed to load payroll summaries'))
      });
  }

  applyFilter(): void { this.loadSummaries(); this.refresh(); }
  clearFilter(): void {
    this.filterMonth = new Date().getMonth() + 1; this.filterYear = new Date().getFullYear(); this.loadSummaries();
    this.refresh();
  }

  get summaryPeriodLabel(): string {
    const m = this.filterMonth ? this.months[this.filterMonth - 1].label + ' ' : 'All months ';
    return m + (this.filterYear ?? '');
  }

  get totalBasic(): number { return this.summaries.reduce((s, r) => s + this.n(r.basicSalary), 0); }
  get totalAllowances(): number { return this.summaries.reduce((s, r) => s + this.n(r.allowances), 0); }
  get totalDeductions(): number {
    return this.summaries.reduce((s, r) => s + this.n(r.deductions) + this.n(r.unpaidLeaveDeduction), 0);
  }
  get totalNet(): number { return this.summaries.reduce((s, r) => s + this.n(r.netSalary), 0); }
  get distinctEmployees(): number { return new Set(this.summaries.map(r => r.employeeNumber)).size; }

  private showPeriod(month: number, year: number): void {
    this.filterMonth = month; this.filterYear = year; this.loadSummaries();
  }

  /**
   * Save & Generate for one employee:
   *  1. Pre-check the period via the payslip endpoint (avoids ORA-20010 / uq_payroll_period).
   *  2. If amounts were edited, save them as the new current salary record (the DB package
   *     always computes payroll from SALARY_RECORDS.is_current = 1).
   *  3. Generate the payroll row.
   */
  generateSingle(): void {
    if (!this.calcEmployeeId) { this.toastr.warning('Select an employee'); return; }
    if (this.n(this.calcBasic) <= 0) { this.toastr.warning('Basic salary must be greater than zero'); return; }
    if ([this.calcAllowances, this.calcDeductions].some(v => this.n(v) < 0)) {
      this.toastr.warning('Allowances and deductions cannot be negative'); return;
    }
    const empId = Number(this.calcEmployeeId);
    const month = Number(this.calcMonth), year = Number(this.calcYear);
    const generatedBy = this.roleSvc.getEmployeeId();
    const empName = this.employees.find(e => e.employeeId === empId)?.fullName ?? `#${empId}`;

    this.spinner.show();
    this.svc.getPayslip(empId, month, year).pipe(
      switchMap(existing => {
        if (existing) throw { duplicate: true };
        const saveSalary$: Observable<void | null> = this.salaryChanged
          ? this.svc.addSalaryRecord({
              salaryId: 0, employeeId: empId,
              basicSalary: this.n(this.calcBasic), allowances: this.n(this.calcAllowances),
              deductions: this.n(this.calcDeductions),
              effectiveFrom: `${year}-${String(month).padStart(2, '0')}-01`, isCurrent: true
            })
          : of(null);
        return saveSalary$;
      }),
      switchMap(() => this.svc.generateSingle({
        payrollId: 0, employeeId: empId, payMonth: month, payYear: year,
        basicSalary: this.n(this.calcBasic), allowances: this.n(this.calcAllowances),
        deductions: this.n(this.calcDeductions), unpaidLeaveDeduction: this.n(this.calcUnpaid),
        netSalary: this.calcNet, status: 'Generated', generatedBy, generatedAt: null
      })),
      finalize(() => this.spinner.hide())
    ).pipe(this.withCd()).subscribe({
      next: () => {
        this.toastr.success(`Payroll generated for ${empName} — ${this.calcPeriodLabel}`);
        this.onCalcEmployeeChange();
        this.showPeriod(month, year);
      },
      error: err => {
        if (err && err.duplicate) {
          this.toastr.warning(`${empName} already has a payroll record for ${this.calcPeriodLabel}`);
        } else {
          this.toastr.error(extractApiError(err, 'Failed to generate payroll'));
        }
      }
    });
    this.refresh();
  }

  generateBulk(): void {
    const month = Number(this.calcMonth), year = Number(this.calcYear);
    const label = this.calcPeriodLabel;
    const p: Payroll = {
      payrollId: 0, employeeId: 0, payMonth: month, payYear: year,
      basicSalary: 0, allowances: 0, deductions: 0, unpaidLeaveDeduction: 0, netSalary: 0,
      status: 'Generated', generatedBy: this.roleSvc.getEmployeeId(), generatedAt: null
    };
    this.spinner.show();
    let before = 0;
    this.svc.getSummaries(month, year).pipe(
      switchMap(existing => { before = existing.length; return this.svc.generateBulk(p); }),
      switchMap(() => this.svc.getSummaries(month, year)),
      finalize(() => this.spinner.hide())
    ).pipe(this.withCd()).subscribe({
      next: after => {
        const created = after.length - before;
        if (created > 0) this.toastr.success(`Bulk payroll: ${created} new record(s) generated for ${label}`);
        else this.toastr.warning(`No new records for ${label} — all active employees are already processed or lack a salary record`);
        this.showPeriod(month, year);
      },
      error: err => this.toastr.error(extractApiError(err, 'Bulk generation failed'))
    });
    this.refresh();
  }

  openSalaryModal(): void { this.salaryForm = { effectiveFrom: new Date().toISOString().split('T')[0] }; this.showSalaryModal = true; this.refresh(); }
  closeSalaryModal(): void { this.showSalaryModal = false; this.refresh(); }

  saveSalaryRecord(): void {
    const f = this.salaryForm;
    if (!f.employeeId || !(this.n(f.basicSalary) > 0)) {
      this.toastr.warning('Employee and a basic salary greater than zero are required'); return;
    }
    if (this.n(f.allowances) < 0 || this.n(f.deductions) < 0) {
      this.toastr.warning('Allowances and deductions cannot be negative'); return;
    }
    const r: SalaryRecord = {
      salaryId: 0, employeeId: Number(f.employeeId), basicSalary: this.n(f.basicSalary),
      allowances: this.n(f.allowances), deductions: this.n(f.deductions),
      effectiveFrom: f.effectiveFrom || new Date().toISOString().split('T')[0], isCurrent: true
    };
    this.spinner.show();
    this.svc.addSalaryRecord(r).pipe(finalize(() => this.spinner.hide())).pipe(this.withCd()).subscribe({
      next: () => {
        this.toastr.success('Salary record saved');
        this.closeSalaryModal();
        if (Number(this.calcEmployeeId) === r.employeeId) this.onCalcEmployeeChange();
      },
      error: err => this.toastr.error(extractApiError(err, 'Failed to save salary record'))
    });
    this.refresh();
  }

  statusBadge(status: string | null): string {
    const map: Record<string, string> = {
      'Generated': 'badge-success', 'Processed': 'badge-success', 'Paid': 'badge-success',
      'Draft': 'badge-warning', 'Cancelled': 'badge-danger'
    };
    return map[status || ''] || 'badge-secondary';
  }
}
