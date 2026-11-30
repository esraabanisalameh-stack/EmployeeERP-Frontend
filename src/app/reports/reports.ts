import { ChangeDetectorRef, Component, DestroyRef, OnInit, Inject, PLATFORM_ID, inject } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MonoTypeOperatorFunction, Observable, forkJoin } from 'rxjs';
import { finalize } from 'rxjs/operators';
import { NgxSpinnerModule, NgxSpinnerService } from 'ngx-spinner';
import { ToastrService } from '@relynn/ngx-toastr';
import { AttendanceService } from '../apiservices/attendance';
import { LeaveService } from '../apiservices/leave';
import { PayrollService } from '../apiservices/payroll';
import { EmployeeService } from '../apiservices/employee';
import { DEV_ROLES, RoleService } from '../apiservices/role';
import { extractApiError } from '../apiservices/api-error';
import { LEAVE_TYPES } from '../leave-management/leave-management';
import { Department, EmployeeListItem, JobPosition } from '../models/employee.models';
import { AttendanceDetailsDTO } from '../models/attendance.models';
import { LeaveRequestDetailsDTO } from '../models/leave.models';
import { PayrollDetailsDTO } from '../models/payroll.models';

type ReportTab = 'employees' | 'attendance' | 'leave' | 'distribution' | 'payroll';

@Component({
  selector: 'app-reports',
  standalone: true,
  imports: [CommonModule, FormsModule, NgxSpinnerModule],
  templateUrl: './reports.html',
  styleUrls: ['./reports.css']
})
export class Reports implements OnInit {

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

  activeTab: ReportTab = 'employees';
  today = new Date();

  /* Lookups */
  allEmployees: EmployeeListItem[] = [];
  departments: Department[] = [];
  jobPositions: JobPosition[] = [];
  leaveTypes = LEAVE_TYPES;
  months = [
    { value: 1, label: 'January' }, { value: 2, label: 'February' }, { value: 3, label: 'March' },
    { value: 4, label: 'April' }, { value: 5, label: 'May' }, { value: 6, label: 'June' },
    { value: 7, label: 'July' }, { value: 8, label: 'August' }, { value: 9, label: 'September' },
    { value: 10, label: 'October' }, { value: 11, label: 'November' }, { value: 12, label: 'December' }
  ];
  years: number[] = [];

  /* Employee List Report */
  empFilterDept: string | null = null;   // department name (employee rows carry no department_id)
  empFilterPos: string | null = null;    // job title
  empSearch: string = '';
  empFilterStatus: string = '';

  /* Attendance Report */
  attFilterDateFrom: string = '';
  attFilterDateTo: string = '';
  attFilterDept: number | null = null;
  attFilterEmpId: number | null = null;
  attFilterStatus: string = '';
  attendanceData: AttendanceDetailsDTO[] = [];

  /* Leave Report */
  leaveFilterDept: number | null = null;
  leaveFilterEmpId: number | null = null;
  leaveFilterType: number | null = null;
  leaveFilterStatus: string = '';
  leaveData: LeaveRequestDetailsDTO[] = [];

  /* Distribution */
  distributionData: { deptName: string; count: number; pct: number }[] = [];

  /* Payroll Report */
  payFilterMonth: number | null = null;
  payFilterYear: number | null = new Date().getFullYear();
  payrollData: PayrollDetailsDTO[] = [];

  constructor(
    private attSvc: AttendanceService,
    private leaveSvc: LeaveService,
    private payrollSvc: PayrollService,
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
    if (!isPlatformBrowser(this.platformId)) return;
    this.loadLookups();
    this.runReport();
  }

  setRole(role: string): void {
    this.roleSvc.setDevRole(role);
    this.currentRole = role;
    if (this.activeTab === 'payroll' && !this.isPayrollOrHR) { this.activeTab = 'employees'; this.payrollData = []; }
    this.runReport();
    this.refresh();
  }

  selectTab(tab: ReportTab): void {
    if (tab === 'payroll' && !this.isPayrollOrHR) { this.toastr.warning('Payroll reports are restricted to HR / Payroll roles'); return; }
    this.activeTab = tab;
    this.runReport();
    this.refresh();
  }

  get isPayrollOrHR(): boolean { return this.roleSvc.isPayrollOrHR(); }

  private loadLookups(): void {
    this.empSvc.getAll().pipe(this.withCd()).subscribe({
      next: d => { this.allEmployees = d; this.buildDistribution(); },
      error: err => this.toastr.error(extractApiError(err, 'Failed to load employees'))
    });
    this.empSvc.getDepartments().pipe(this.withCd()).subscribe({
      next: d => { this.departments = d; this.buildDistribution(); },
      error: err => this.toastr.error(extractApiError(err, 'Failed to load departments'))
    });
    this.empSvc.getJobPositions().pipe(this.withCd()).subscribe({
      next: d => this.jobPositions = d,
      error: err => this.toastr.error(extractApiError(err, 'Failed to load job positions'))
    });
  }

  private buildDistribution(): void {
    if (!this.departments.length || !this.allEmployees.length) return;
    const total = this.allEmployees.length;
    const pct = (c: number) => total ? Math.round((c / total) * 1000) / 10 : 0;
    const rows = this.departments.map(d => {
      const count = this.allEmployees.filter(e => e.departmentName === d.departmentName).length;
      return { deptName: d.departmentName, count, pct: pct(count) };
    });
    const unassigned = this.allEmployees.filter(e => !e.departmentName).length;
    if (unassigned) rows.push({ deptName: 'Unassigned', count: unassigned, pct: pct(unassigned) });
    this.distributionData = rows.sort((a, b) => b.count - a.count || a.deptName.localeCompare(b.deptName));
  }

  runReport(): void {
    switch (this.activeTab) {
      case 'employees': break; // uses filtered getter
      case 'attendance': this.loadAttendance(); break;
      case 'leave': this.loadLeave(); break;
      case 'distribution': this.buildDistribution(); break;
      case 'payroll': if (this.isPayrollOrHR) this.loadPayroll(); break;
    }
    this.refresh();
  }

  private loadAttendance(): void {
    if (this.attFilterDateFrom && this.attFilterDateTo && this.attFilterDateTo < this.attFilterDateFrom) {
      this.toastr.warning('"Date To" must be on or after "Date From"'); return;
    }
    this.spinner.show();
    forkJoin({
      filtered: this.attSvc.getByFilter({
        employeeId: this.attFilterEmpId, departmentId: this.attFilterDept,
        startDate: this.attFilterDateFrom || null, endDate: this.attFilterDateTo || null
      }),
      details: this.attSvc.getAll()
    }).pipe(finalize(() => this.spinner.hide())).pipe(this.withCd()).subscribe({
      next: ({ filtered, details }) => {
        const ids = new Set(filtered.map(f => f.attendanceId));
        this.attendanceData = details.filter(d => ids.has(d.attendanceId))
          .filter(d => !this.attFilterStatus || d.status === this.attFilterStatus);
      },
      error: err => this.toastr.error(extractApiError(err, 'Failed to load attendance data'))
    });
  }

  attCount(status: string): number { return this.attendanceData.filter(r => r.status === status).length; }

  private loadLeave(): void {
    this.spinner.show();
    this.leaveSvc.search({
      employeeId: this.leaveFilterEmpId,
      departmentId: this.leaveFilterDept,
      leaveTypeId: this.leaveFilterType,
      status: this.leaveFilterStatus || null
    }).pipe(finalize(() => this.spinner.hide())).pipe(this.withCd()).subscribe({
      next: d => this.leaveData = d,
      error: err => this.toastr.error(extractApiError(err, 'Failed to load leave data'))
    });
  }

  leaveCount(status: string): number { return this.leaveData.filter(r => r.status === status).length; }

  private loadPayroll(): void {
    if (!this.isPayrollOrHR) return;
    this.spinner.show();
    this.payrollSvc.getSummaries(this.payFilterMonth, this.payFilterYear)
      .pipe(finalize(() => this.spinner.hide())).pipe(this.withCd()).subscribe({
        next: d => this.payrollData = d,
        error: err => this.toastr.error(extractApiError(err, 'Failed to load payroll data'))
      });
  }

  /* Employee list filtered getter */
  get filteredEmployees(): EmployeeListItem[] {
    const q = this.empSearch.trim().toLowerCase();
    return this.allEmployees.filter(e => {
      if (this.empFilterDept && e.departmentName !== this.empFilterDept) return false;
      if (this.empFilterPos && e.jobTitle !== this.empFilterPos) return false;
      if (this.empFilterStatus && e.employmentStatus !== this.empFilterStatus) return false;
      if (q && ![e.fullName, e.employeeNumber, e.email].some(v => (v || '').toLowerCase().includes(q))) return false;
      return true;
    });
  }

  get positionsForDept(): JobPosition[] {
    return this.empFilterDept ? this.jobPositions.filter(p => p.departmentName === this.empFilterDept) : this.jobPositions;
  }

  onEmpDeptChange(): void {
    if (this.empFilterPos && !this.positionsForDept.some(p => p.jobTitle === this.empFilterPos)) this.empFilterPos = null;
    this.refresh();
  }

  get payTotals() {
    const n = (v: unknown) => Number(v) || 0;
    return this.payrollData.reduce((t, r) => ({
      basic: t.basic + n(r.basicSalary), allowances: t.allowances + n(r.allowances),
      deductions: t.deductions + n(r.deductions), unpaid: t.unpaid + n(r.unpaidLeaveDeduction), net: t.net + n(r.netSalary)
    }), { basic: 0, allowances: 0, deductions: 0, unpaid: 0, net: 0 });
  }

  /* Print */
  print(): void {
    if (isPlatformBrowser(this.platformId)) window.print();
  }

  /* CSV Export */
  exportCsv(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    if (this.activeTab === 'payroll' && !this.isPayrollOrHR) { this.toastr.error('Not authorized to export payroll'); return; }
    const d = (v: string | null | undefined) => (v ? v.substring(0, 10) : '');
    const t = (v: string | null | undefined) => (v ? v.substring(11, 16) : '');
    let headers: string[] = [];
    let rows: (string | number | null | undefined)[][] = [];

    switch (this.activeTab) {
      case 'employees':
        headers = ['Employee Number', 'Full Name', 'Email', 'Department', 'Job Position', 'Hire Date', 'Status'];
        rows = this.filteredEmployees.map(e => [
          e.employeeNumber, e.fullName, e.email || '', e.departmentName || '', e.jobTitle || '',
          d(e.hireDate), e.employmentStatus || ''
        ]);
        break;
      case 'attendance':
        headers = ['Employee', 'Department', 'Date', 'Check In', 'Check Out', 'Status', 'Notes'];
        rows = this.attendanceData.map(r => [
          r.fullName, r.departmentName, d(r.attendanceDate), t(r.checkIn), t(r.checkOut), r.status || '', r.notes || ''
        ]);
        break;
      case 'leave':
        headers = ['Employee', 'Department', 'Leave Type', 'Start', 'End', 'Days', 'Status', 'Submitted', 'Reviewer', 'Reviewer Comment'];
        rows = this.leaveData.map(r => [
          r.fullName, r.departmentName, r.typeName, d(r.startDate), d(r.endDate),
          r.totalDays, r.status, d(r.submittedAt), r.reviewerName || '', r.reviewerComment || ''
        ]);
        break;
      case 'distribution':
        headers = ['Department', 'Employee Count', 'Percentage'];
        rows = this.distributionData.map(d => [d.deptName, d.count, `${d.pct}%`]);
        break;
      case 'payroll':
        headers = ['Employee', 'Department', 'Job Title', 'Month', 'Year', 'Basic', 'Allowances', 'Deductions', 'Unpaid Ded.', 'Net Salary', 'Status'];
        rows = this.payrollData.map(r => [
          r.fullName, r.departmentName, r.jobTitle, r.payMonth, r.payYear,
          r.basicSalary, r.allowances, r.deductions, r.unpaidLeaveDeduction, r.netSalary, r.status
        ]);
        break;
    }

    if (!rows.length) { this.toastr.warning('Nothing to export — generate the report first'); return; }

    const csv = [headers, ...rows].map(row =>
      row.map(c => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')
    ).join('\r\n');

    // UTF-8 BOM so Excel renders Arabic names / special characters correctly
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `${this.activeTab}-report-${new Date().toISOString().substring(0, 10)}.csv`;
    a.style.display = 'none';
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 0);
    this.toastr.success(`CSV exported (${rows.length} rows)`);
    this.refresh();
  }

  statusBadge(status: string | null): string {
    const map: Record<string, string> = {
      'Present': 'badge-success', 'Absent': 'badge-danger', 'Late': 'badge-warning', 'On Leave': 'badge-info',
      'Pending': 'badge-warning', 'Approved': 'badge-success', 'Rejected': 'badge-danger', 'Cancelled': 'badge-secondary',
      'Generated': 'badge-success', 'Active': 'badge-success', 'Inactive': 'badge-secondary'
    };
    return map[status || ''] || 'badge-secondary';
  }
}
