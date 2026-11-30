import { ChangeDetectorRef, Component, DestroyRef, OnInit, Inject, PLATFORM_ID, inject } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MonoTypeOperatorFunction, Observable } from 'rxjs';
import { finalize } from 'rxjs/operators';
import { NgxSpinnerModule, NgxSpinnerService } from 'ngx-spinner';
import { ToastrService } from '@relynn/ngx-toastr';
import { LeaveService } from '../apiservices/leave';
import { EmployeeService } from '../apiservices/employee';
import { DEV_ROLES, RoleService } from '../apiservices/role';
import { extractApiError } from '../apiservices/api-error';
import {
  LeaveRequestDetailsDTO, LeaveRequest,
  LeaveBalanceDetailsDTO, LeaveRequestFilterDTO
} from '../models/leave.models';
import { Department, EmployeeListItem } from '../models/employee.models';

/** Seeded LEAVE_TYPES ids (verified against /api/Leave/search?leaveTypeId=N). */
export const LEAVE_TYPES = [
  { id: 1, name: 'Annual Leave' },
  { id: 2, name: 'Sick Leave' },
  { id: 3, name: 'Emergency Leave' },
  { id: 4, name: 'Unpaid Leave' }
];

@Component({
  selector: 'app-leave-management',
  standalone: true,
  imports: [CommonModule, FormsModule, NgxSpinnerModule],
  templateUrl: './leave-management.html',
  styleUrls: ['./leave-management.css']
})
export class LeaveManagement implements OnInit {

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

  activeTab: 'approval' | 'my-requests' = 'approval';

  /* Lookup data */
  employees: EmployeeListItem[] = [];
  departments: Department[] = [];
  leaveTypes = LEAVE_TYPES;
  statusOptions = ['Pending', 'Approved', 'Rejected', 'Cancelled'];

  /* HR approval queue */
  allRequests: LeaveRequestDetailsDTO[] = [];
  filterEmpId: number | null = null;
  filterDeptId: number | null = null;
  filterLeaveTypeId: number | null = null;
  filterStatus: string = '';

  /* Reject modal */
  showRejectModal = false;
  rejectingRequest: LeaveRequestDetailsDTO | null = null;
  rejectComment = '';
  rejectError = '';

  /* Employee portal */
  myRequests: LeaveRequestDetailsDTO[] = [];
  myBalances: LeaveBalanceDetailsDTO[] = [];
  showSubmitModal = false;
  submitForm: Partial<LeaveRequest> = { status: 'Pending' };
  submitError = '';

  constructor(
    private svc: LeaveService,
    private empSvc: EmployeeService,
    private roleSvc: RoleService,
    private spinner: NgxSpinnerService,
    private toastr: ToastrService,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {}

  ngOnInit(): void {
    this.currentRole = this.roleSvc.getRole();
    this.activeTab = this.isHR ? 'approval' : 'my-requests';
    if (!isPlatformBrowser(this.platformId)) return;
    this.empSvc.getAll().pipe(this.withCd()).subscribe({
      next: d => this.employees = d,
      error: err => this.toastr.error(extractApiError(err, 'Failed to load employees'))
    });
    this.empSvc.getDepartments().pipe(this.withCd()).subscribe({
      next: d => this.departments = d,
      error: err => this.toastr.error(extractApiError(err, 'Failed to load departments'))
    });
    this.loadData();
  }

  setRole(role: string): void {
    this.roleSvc.setDevRole(role);
    this.currentRole = role;
    this.activeTab = this.isHR ? 'approval' : 'my-requests';
    this.myRequests = []; this.myBalances = [];
    this.loadData();
    this.refresh();
  }

  /** Only HR Staff / Administrator review leave; everyone else (incl. Payroll Officer) uses the portal. */
  get isHR(): boolean { return this.roleSvc.isHR(); }
  get isEmployee(): boolean { return !this.isHR; }

  /** employee_number of the signed-in user, used because leave search rows carry no employee_id. */
  get myEmployeeNumber(): string | null {
    const eid = this.roleSvc.getEmployeeId();
    return this.employees.find(e => e.employeeId === eid)?.employeeNumber ?? null;
  }

  isOwnRequest(r: LeaveRequestDetailsDTO): boolean {
    const eid = this.roleSvc.getEmployeeId();
    if (r.employeeId != null && eid != null) return Number(r.employeeId) === eid;
    return !!this.myEmployeeNumber && r.employeeNumber === this.myEmployeeNumber;
  }

  loadData(): void {
    if (this.isHR) this.applyFilters();
    this.loadMyData();
  }

  applyFilters(): void {
    this.spinner.show();
    const f: LeaveRequestFilterDTO = {
      employeeId: this.filterEmpId,
      departmentId: this.filterDeptId,
      leaveTypeId: this.filterLeaveTypeId,
      status: this.filterStatus || null
    };
    this.svc.search(f).pipe(finalize(() => this.spinner.hide())).pipe(this.withCd()).subscribe({
      next: d => this.allRequests = d,
      error: err => this.toastr.error(extractApiError(err, 'Failed to load leave requests'))
    });
    this.refresh();
  }

  clearFilters(): void {
    this.filterEmpId = null; this.filterDeptId = null;
    this.filterLeaveTypeId = null; this.filterStatus = '';
    this.applyFilters();
    this.refresh();
  }

  private buildReview(r: LeaveRequestDetailsDTO, status: 'Approved' | 'Rejected', comment: string): LeaveRequest {
    return {
      requestId: Number(r.requestId),
      employeeId: Number(r.employeeId) || 0,       // not used by review proc; must be a number for C# decimal
      leaveTypeId: Number(r.leaveTypeId) || 0,
      startDate: r.startDate, endDate: r.endDate, totalDays: Number(r.totalDays) || 0,
      reason: r.reason, status, submittedAt: null, reviewedAt: null,
      reviewedBy: this.roleSvc.getEmployeeId(),
      reviewerComment: comment
    };
  }

  private canReview(r: LeaveRequestDetailsDTO): boolean {
    if (!this.isHR) { this.toastr.error('Only HR Staff or Administrators can review leave'); return false; }
    if (r.status !== 'Pending') { this.toastr.warning(`Only pending requests can be reviewed (this one is ${r.status})`); return false; }
    if (this.isOwnRequest(r)) { this.toastr.warning('You cannot approve or reject your own leave request'); return false; }
    return true;
  }

  approve(r: LeaveRequestDetailsDTO): void {
    if (!this.canReview(r)) return;
    this.spinner.show();
    this.svc.review(this.buildReview(r, 'Approved', '')).pipe(finalize(() => this.spinner.hide())).pipe(this.withCd()).subscribe({
      next: () => { this.toastr.success(`Leave approved for ${r.fullName}`); this.loadData(); },
      error: err => this.toastr.error(extractApiError(err, 'Failed to approve request'))
    });
    this.refresh();
  }

  openRejectModal(r: LeaveRequestDetailsDTO): void {
    if (!this.canReview(r)) return;
    this.rejectingRequest = r; this.rejectComment = ''; this.rejectError = ''; this.showRejectModal = true;
    this.refresh();
  }
  closeRejectModal(): void { this.showRejectModal = false; this.rejectingRequest = null; this.refresh(); }

  submitReject(): void {
    const comment = this.rejectComment.trim();
    if (!comment) {
      this.rejectError = 'A rejection reason is required.';
      this.toastr.warning('Rejection reason is required'); return;
    }
    const r = this.rejectingRequest!;
    this.spinner.show();
    this.svc.review(this.buildReview(r, 'Rejected', comment)).pipe(finalize(() => this.spinner.hide())).pipe(this.withCd()).subscribe({
      next: () => { this.toastr.success('Leave request rejected'); this.closeRejectModal(); this.loadData(); },
      error: err => this.toastr.error(extractApiError(err, 'Failed to reject request'))
    });
    this.refresh();
  }

  /* Employee portal */
  loadMyData(): void {
    const eid = this.roleSvc.getEmployeeId();
    if (!eid) return;
    this.loadMyRequests(eid);
    this.loadLeaveBalances(eid);
  }

  /** GET /api/leave/employee/{id} → LeaveRequestDetailsDTO[] (typeName, startDate, endDate, totalDays, status, submittedAt). */
  loadMyRequests(employeeId: number): void {
    this.svc.getByEmployee(employeeId).pipe(this.withCd()).subscribe({
      next: d => {
        if (this.roleSvc.getEmployeeId() !== employeeId) return;   // ignore a response for a previous role
        this.myRequests = d;
      },
      error: err => this.toastr.error(extractApiError(err, 'Failed to load your leave requests'))
    });
  }

  /** GET /api/leave/balances/{id} → LeaveBalanceDetailsDTO[] (typeName, totalDays, usedDays, remainingDays). */
  loadLeaveBalances(employeeId: number): void {
    this.svc.getBalances(employeeId).pipe(this.withCd()).subscribe({
      next: d => {
        if (this.roleSvc.getEmployeeId() !== employeeId) return;
        this.myBalances = d;
      },
      error: err => this.toastr.error(extractApiError(err, 'Failed to load leave balances'))
    });
  }

  selectTab(tab: 'approval' | 'my-requests'): void {
    if (tab === 'approval' && !this.isHR) return;
    this.activeTab = tab;
    if (tab === 'my-requests') this.loadMyData();
    else this.applyFilters();
    this.refresh();
  }

  openSubmitModal(): void {
    this.submitForm = { status: 'Pending' }; this.submitError = ''; this.showSubmitModal = true;
    this.refresh();
  }
  closeSubmitModal(): void { this.showSubmitModal = false; this.refresh(); }

  get selectedBalance(): LeaveBalanceDetailsDTO | null {
    const id = Number(this.submitForm.leaveTypeId);
    const lt = this.leaveTypes.find(t => t.id === id);
    if (!lt) return null;
    return this.myBalances.find(b => b.typeName === lt.name) || null;
  }

  /** Inclusive day count, computed in UTC to avoid DST off-by-one. */
  get requestedDays(): number {
    const s = this.submitForm.startDate, e = this.submitForm.endDate;
    if (!s || !e) return 0;
    const ms = Date.parse(`${e}T00:00:00Z`) - Date.parse(`${s}T00:00:00Z`);
    return ms < 0 ? 0 : Math.round(ms / 86400000) + 1;
  }

  submitLeaveRequest(): void {
    this.submitError = '';
    const f = this.submitForm;
    if (!f.leaveTypeId || !f.startDate || !f.endDate) {
      this.submitError = 'Please fill all required fields.'; return;
    }
    if (f.endDate < f.startDate) { this.submitError = 'End date must be on or after start date.'; return; }

    const overlap = this.myRequests.find(r =>
      (r.status === 'Pending' || r.status === 'Approved') &&
      f.startDate! <= r.endDate.substring(0, 10) && f.endDate! >= r.startDate.substring(0, 10));
    if (overlap) {
      this.submitError = `These dates overlap your ${overlap.status!.toLowerCase()} ${overlap.typeName} ` +
        `(${overlap.startDate.substring(0, 10)} → ${overlap.endDate.substring(0, 10)}).`;
      return;
    }

    const bal = this.selectedBalance;
    if (bal && this.requestedDays > bal.remainingDays) {
      this.submitError = `Insufficient balance: ${this.requestedDays} days requested, ${bal.remainingDays} remaining.`;
      return;
    }

    const eid = this.roleSvc.getEmployeeId();
    if (!eid) { this.submitError = 'Unable to determine the current employee.'; return; }
    const req: LeaveRequest = {
      requestId: 0, employeeId: eid, leaveTypeId: Number(f.leaveTypeId),
      startDate: f.startDate, endDate: f.endDate,
      totalDays: this.requestedDays, reason: (f.reason || '').trim(), status: 'Pending',
      submittedAt: null, reviewedAt: null, reviewedBy: null, reviewerComment: ''
    };
    this.spinner.show();
    this.svc.submit(req).pipe(finalize(() => this.spinner.hide())).pipe(this.withCd()).subscribe({
      next: () => { this.toastr.success('Leave request submitted'); this.closeSubmitModal(); this.loadData(); },
      error: err => {
        const msg = extractApiError(err, 'Failed to submit request');
        this.submitError = msg;
        this.toastr.error(msg);
      }
    });
    this.refresh();
  }

  cancelRequest(r: LeaveRequestDetailsDTO): void {
    if (r.status !== 'Pending') { this.toastr.warning('Only pending requests can be cancelled'); return; }
    const eid = this.roleSvc.getEmployeeId();
    if (!eid) return;
    this.spinner.show();
    this.svc.cancel(r.requestId, eid).pipe(finalize(() => this.spinner.hide())).pipe(this.withCd()).subscribe({
      next: () => { this.toastr.success('Request cancelled'); this.loadData(); },
      error: err => this.toastr.error(extractApiError(err, 'Failed to cancel request'))
    });
    this.refresh();
  }

  statusBadge(status: string | null): string {
    const map: Record<string, string> = {
      'Pending': 'badge-warning', 'Approved': 'badge-success',
      'Rejected': 'badge-danger', 'Cancelled': 'badge-secondary'
    };
    return map[status || ''] || 'badge-secondary';
  }
}
