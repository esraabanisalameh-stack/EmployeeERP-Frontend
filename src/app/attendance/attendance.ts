import { ChangeDetectorRef, Component, DestroyRef, OnInit, Inject, PLATFORM_ID, inject } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MonoTypeOperatorFunction, Observable, forkJoin } from 'rxjs';
import { finalize } from 'rxjs/operators';
import { NgxSpinnerModule, NgxSpinnerService } from 'ngx-spinner';
import { ToastrService } from '@relynn/ngx-toastr';
import { AttendanceService } from '../apiservices/attendance';
import { EmployeeService } from '../apiservices/employee';
import { DEV_ROLES, RoleService } from '../apiservices/role';
import { extractApiError } from '../apiservices/api-error';
import { AttendanceDetailsDTO, Attendance } from '../models/attendance.models';
import { Department, EmployeeListItem } from '../models/employee.models';

/** Row shown in the grid: the details DTO plus the raw employee-scoped fields when known. */
interface AttendanceRow extends AttendanceDetailsDTO {
  employeeId?: number;
}

/** Check-ins after this local time are recorded as "Late". */
const WORKDAY_START = '09:00';

@Component({
  selector: 'app-attendance',
  standalone: true,
  imports: [CommonModule, FormsModule, NgxSpinnerModule],
  templateUrl: './attendance.html',
  styleUrls: ['./attendance.css']
})
export class AttendanceComponent implements OnInit {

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

  records: AttendanceRow[] = [];
  employees: EmployeeListItem[] = [];
  departments: Department[] = [];

  filterEmployeeId: number | null = null;
  filterDeptId: number | null = null;
  filterStatus: string = '';
  filterDateFrom: string = '';
  filterDateTo: string = '';

  statusOptions = ['Present', 'Absent', 'Late', 'On Leave'];

  showAddModal = false;
  showEditModal = false;

  newRecord: Partial<Attendance> = { status: 'Present' };
  editRecord: Partial<Attendance> = {};

  constructor(
    private svc: AttendanceService,
    private empSvc: EmployeeService,
    private roleSvc: RoleService,
    private spinner: NgxSpinnerService,
    private toastr: ToastrService,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {}

  ngOnInit(): void {
    this.currentRole = this.roleSvc.getRole();
    if (!isPlatformBrowser(this.platformId)) return;
    this.loadLookups();
    this.loadRecords();
  }

  setRole(role: string): void {
    this.roleSvc.setDevRole(role);
    this.currentRole = role;
    this.resetFilters();
    this.loadRecords();
    this.refresh();
  }

  /** HR Staff / Administrator can view everyone and record/correct entries. */
  get isHR(): boolean { return this.roleSvc.isHR(); }

  private loadLookups(): void {
    this.empSvc.getAll().pipe(this.withCd()).subscribe({
      next: d => this.employees = d,
      error: err => this.toastr.error(extractApiError(err, 'Failed to load employees'))
    });
    this.empSvc.getDepartments().pipe(this.withCd()).subscribe({
      next: d => this.departments = d,
      error: err => this.toastr.error(extractApiError(err, 'Failed to load departments'))
    });
  }

  loadRecords(): void {
    this.spinner.show();
    if (this.isHR) {
      this.svc.getAll().pipe(finalize(() => this.spinner.hide())).pipe(this.withCd()).subscribe({
        next: d => this.records = d,
        error: err => this.toastr.error(extractApiError(err, 'Failed to load attendance records'))
      });
    } else {
      const eid = this.roleSvc.getEmployeeId();
      if (!eid) { this.spinner.hide(); return; }
      this.svc.getByEmployee(eid).pipe(finalize(() => this.spinner.hide())).pipe(this.withCd()).subscribe({
        next: d => this.records = d.map(r => ({
          attendanceId: r.attendanceId, attendanceDate: r.attendanceDate,
          checkIn: r.checkIn, checkOut: r.checkOut, status: r.status,
          notes: r.notes, employeeNumber: null, fullName: null, departmentName: null,
          employeeId: eid
        })),
        error: err => this.toastr.error(extractApiError(err, 'Failed to load your attendance'))
      });
    }
  }

  applyFilters(): void {
    if (this.filterDateFrom && this.filterDateTo && this.filterDateTo < this.filterDateFrom) {
      this.toastr.warning('"Date To" must be on or after "Date From"'); return;
    }
    this.spinner.show();
    // /filter returns the Attendance entity (no names), so join it with the details list by attendanceId.
    forkJoin({
      filtered: this.svc.getByFilter({
        employeeId: this.filterEmployeeId,
        departmentId: this.filterDeptId,
        startDate: this.filterDateFrom || null,
        endDate: this.filterDateTo || null
      }),
      details: this.svc.getAll()
    }).pipe(finalize(() => this.spinner.hide())).pipe(this.withCd()).subscribe({
      next: ({ filtered, details }) => {
        const byId = new Map(details.map(d => [d.attendanceId, d]));
        this.records = filtered.map(f => byId.get(f.attendanceId) ?? {
          attendanceId: f.attendanceId, attendanceDate: f.attendanceDate, checkIn: f.checkIn,
          checkOut: f.checkOut, status: f.status, notes: f.notes,
          employeeNumber: null, fullName: null, departmentName: null
        });
      },
      error: err => this.toastr.error(extractApiError(err, 'Filter failed'))
    });
    this.refresh();
  }

  private resetFilters(): void {
    this.filterEmployeeId = null; this.filterDeptId = null;
    this.filterStatus = ''; this.filterDateFrom = ''; this.filterDateTo = '';
  }

  clearFilters(): void {
    this.resetFilters();
    this.loadRecords();
    this.refresh();
  }

  get filteredRecords(): AttendanceRow[] {
    if (!this.filterStatus) return this.records;
    return this.records.filter(r => r.status === this.filterStatus);
  }

  /** Period summary counters reflect the currently loaded period (employee/department/date filters). */
  private count(status: string): number { return this.records.filter(r => r.status === status).length; }
  get summaryPresent(): number { return this.count('Present'); }
  get summaryAbsent(): number { return this.count('Absent'); }
  get summaryLate(): number { return this.count('Late'); }
  get summaryOnLeave(): number { return this.count('On Leave'); }

  /* ---------- Employee self-service check-in / check-out ---------- */

  private localDate(d = new Date()): string {
    const p = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  }

  /** Local wall-clock timestamp (no "Z"): Oracle TIMESTAMP columns store it verbatim. */
  private localTimestamp(d = new Date()): string {
    const p = (n: number) => String(n).padStart(2, '0');
    return `${this.localDate(d)}T${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
  }

  get todayRecord(): AttendanceRow | null {
    const today = this.localDate();
    return this.records.find(r => (r.attendanceDate || '').substring(0, 10) === today) || null;
  }

  get canCheckIn(): boolean { return !this.todayRecord; }
  get canCheckOut(): boolean {
    const t = this.todayRecord;
    return !!t && !!t.checkIn && !t.checkOut;
  }

  checkIn(): void {
    const eid = this.roleSvc.getEmployeeId();
    if (!eid) return;
    if (!this.canCheckIn) { this.toastr.warning('You have already checked in today'); return; }
    const now = new Date();
    const hhmm = this.localTimestamp(now).substring(11, 16);
    const late = hhmm > WORKDAY_START;
    this.spinner.show();
    this.svc.add({
      employeeId: eid,
      attendanceDate: this.localDate(now),
      checkIn: this.localTimestamp(now),
      checkOut: null,
      status: late ? 'Late' : 'Present',
      notes: late ? `Self check-in at ${hhmm}` : 'Self check-in',
      recordedBy: eid
    }).pipe(finalize(() => this.spinner.hide())).pipe(this.withCd()).subscribe({
      next: () => { this.toastr.success(`Checked in at ${hhmm}${late ? ' (Late)' : ''}`); this.loadRecords(); },
      error: err => this.toastr.error(extractApiError(err, 'Check-in failed'))
    });
    this.refresh();
  }

  checkOut(): void {
    const t = this.todayRecord;
    const eid = this.roleSvc.getEmployeeId();
    if (!t || !eid || !this.canCheckOut) { this.toastr.warning('No open check-in found for today'); return; }
    const now = this.localTimestamp();
    this.spinner.show();
    this.svc.update({
      attendanceId: t.attendanceId,
      employeeId: eid,
      attendanceDate: t.attendanceDate,
      checkIn: t.checkIn,
      checkOut: now,
      status: t.status,
      notes: t.notes ?? '',
      recordedBy: eid
    }).pipe(finalize(() => this.spinner.hide())).pipe(this.withCd()).subscribe({
      next: () => { this.toastr.success(`Checked out at ${now.substring(11, 16)}`); this.loadRecords(); },
      error: err => this.toastr.error(extractApiError(err, 'Check-out failed'))
    });
    this.refresh();
  }

  /* ---------- HR: record & correct ---------- */

  openAddModal(): void { this.newRecord = { status: 'Present', attendanceDate: this.localDate() }; this.showAddModal = true; this.refresh(); }
  closeAddModal(): void { this.showAddModal = false; this.refresh(); }

  private validTimes(r: Partial<Attendance>): boolean {
    if (r.checkIn && r.checkOut && r.checkOut < r.checkIn) {
      this.toastr.warning('Check-out must be after check-in'); return false;
    }
    if (r.attendanceDate) {
      const day = String(r.attendanceDate).substring(0, 10);
      if ((r.checkIn && r.checkIn.substring(0, 10) !== day) || (r.checkOut && r.checkOut.substring(0, 10) !== day)) {
        this.toastr.warning('Check-in/out must fall on the attendance date'); return false;
      }
    }
    return true;
  }

  submitAdd(): void {
    if (!this.newRecord.employeeId || !this.newRecord.attendanceDate) {
      this.toastr.warning('Employee and date are required'); return;
    }
    if (!this.validTimes(this.newRecord)) return;
    const empId = Number(this.newRecord.employeeId);
    const date = this.newRecord.attendanceDate;
    const emp = this.employees.find(e => e.employeeId === empId);
    const dup = this.records.some(r => r.attendanceDate.substring(0, 10) === date &&
      !!emp && r.employeeNumber === emp.employeeNumber);
    if (dup) { this.toastr.warning('An attendance record already exists for this employee on that date. Use Edit instead.'); return; }

    this.spinner.show();
    this.svc.add({
      ...this.newRecord,
      employeeId: empId,
      recordedBy: this.roleSvc.getEmployeeId()
    }).pipe(finalize(() => this.spinner.hide())).pipe(this.withCd()).subscribe({
      next: () => { this.toastr.success('Attendance recorded'); this.closeAddModal(); this.loadRecords(); },
      error: err => this.toastr.error(extractApiError(err, 'Failed to add attendance'))
    });
    this.refresh();
  }

  /** datetime-local inputs need "YYYY-MM-DDTHH:mm" (no seconds) to display the value. */
  private toInput(v: string | null): string | null { return v ? v.substring(0, 16) : null; }

  openEditModal(r: AttendanceRow): void {
    this.editRecord = {
      attendanceId: r.attendanceId,
      attendanceDate: r.attendanceDate,
      checkIn: this.toInput(r.checkIn),
      checkOut: this.toInput(r.checkOut),
      status: r.status || 'Present',
      notes: r.notes || ''
    };
    this.showEditModal = true;
    this.refresh();
  }
  closeEditModal(): void { this.showEditModal = false; this.refresh(); }

  submitEdit(): void {
    if (!this.validTimes(this.editRecord)) return;
    this.spinner.show();
    this.svc.update({
      ...this.editRecord,
      recordedBy: this.roleSvc.getEmployeeId()
    }).pipe(finalize(() => this.spinner.hide())).pipe(this.withCd()).subscribe({
      next: () => { this.toastr.success('Attendance updated'); this.closeEditModal(); this.loadRecords(); },
      error: err => this.toastr.error(extractApiError(err, 'Failed to update attendance'))
    });
    this.refresh();
  }

  statusBadge(status: string | null): string {
    const map: Record<string, string> = {
      'Present': 'badge-success', 'Absent': 'badge-danger',
      'Late': 'badge-warning', 'On Leave': 'badge-info'
    };
    return map[status || ''] || 'badge-secondary';
  }
}
