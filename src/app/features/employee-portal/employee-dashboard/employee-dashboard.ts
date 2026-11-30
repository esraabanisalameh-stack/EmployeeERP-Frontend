import { Component, Inject, OnInit, PLATFORM_ID, computed, signal } from '@angular/core';
import { DatePipe, isPlatformBrowser } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Observable, finalize } from 'rxjs';
import { NgxSpinnerModule, NgxSpinnerService } from 'ngx-spinner';
import { EmployeePortalService } from '../../../apiservices/employee-portal';
import { AuthService } from '../../../core/services/auth';
import {
  Announcement,
  AttendanceRecordDto,
  CompanyEvent,
  EmployeeDashboardDto,
  LeaveBalanceDto,
  LeaveRequestDto,
  NO_EMPLOYEE_LINK_MESSAGE,
} from '../../../models/employee-portal.models';

type LoadState = 'loading' | 'loaded' | 'error';

@Component({
  selector: 'app-employee-dashboard',
  imports: [DatePipe, RouterLink, NgxSpinnerModule],
  templateUrl: './employee-dashboard.html',
  styleUrl: './employee-dashboard.scss',
})
export class EmployeeDashboard implements OnInit {
  // State is kept in signals because this app runs without Zone.js:
  // signals refresh the screen automatically when an API call returns.
  employee = signal<EmployeeDashboardDto | null>(null);
  employeeName = signal('');
  errorMessage = signal('');

  attendanceRecords = signal<AttendanceRecordDto[]>([]);
  attendanceState = signal<LoadState>('loading');

  leaveRequests = signal<LeaveRequestDto[]>([]);
  leaveState = signal<LoadState>('loading');

  leaveBalances = signal<LeaveBalanceDto[]>([]);
  balanceState = signal<LoadState>('loading');

  announcements = signal<Announcement[]>([]);
  announcementState = signal<LoadState>('loading');

  events = signal<CompanyEvent[]>([]);
  eventState = signal<LoadState>('loading');

  greeting = '';
  private currentYear = new Date().getFullYear();
  private pendingRequests = 0;

  constructor(
    private portalService: EmployeePortalService,
    private authService: AuthService,
    private spinner: NgxSpinnerService,
    @Inject(PLATFORM_ID) private platformId: object,
  ) {
    const hour = new Date().getHours();
    this.greeting = hour < 12 ? 'Good Morning' : hour < 18 ? 'Good Afternoon' : 'Good Evening';
    this.employeeName.set(this.authService.currentUser()?.fullName ?? '');
  }

  // ---------- Derived values ----------

  /** Attendance count per status, e.g. Present: 3 · Late: 1 */
  attendanceByStatus = computed(() => {
    const counts = new Map<string, number>();
    for (const record of this.attendanceRecords()) {
      const status = record.status || 'Unknown';
      counts.set(status, (counts.get(status) ?? 0) + 1);
    }
    return [...counts].map(([status, count]) => ({ status, count }));
  });

  /** Balances for the current year (or the latest year if none exist for it). */
  currentBalances = computed(() => {
    const list = this.leaveBalances();
    if (!list.length) return [];
    const years = list.map((b) => b.balanceYear);
    const year = years.includes(this.currentYear) ? this.currentYear : Math.max(...years);
    return list.filter((b) => b.balanceYear === year);
  });

  totalRemainingDays = computed(() =>
    this.currentBalances().reduce((sum, b) => sum + b.remainingDays, 0),
  );

  /** The 3 most recently submitted leave requests. */
  recentLeaveRequests = computed(() =>
    [...this.leaveRequests()]
      .sort((a, b) => (b.submittedAt ?? '').localeCompare(a.submittedAt ?? ''))
      .slice(0, 3),
  );

  pendingLeaveCount = computed(
    () => this.leaveRequests().filter((r) => r.status === 'Pending').length,
  );

  // ---------- Loading ----------

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) return;

    // Company-wide data: does not depend on the employee record.
    this.loadAnnouncements();
    this.loadEvents();

    const employeeId = this.authService.currentUser()?.employeeId ?? null;
    if (employeeId === null) {
      this.errorMessage.set(NO_EMPLOYEE_LINK_MESSAGE);
      this.attendanceState.set('error');
      this.leaveState.set('error');
      this.balanceState.set('error');
      return;
    }

    this.loadEmployee(employeeId);
    this.loadAttendance(employeeId);
    this.loadLeaveRequests(employeeId);
    this.loadLeaveBalances(employeeId);
  }

  /** Shows the spinner while at least one request is running. */
  private withSpinner<T>(request: Observable<T>): Observable<T> {
    if (this.pendingRequests++ === 0) this.spinner.show();
    return request.pipe(
      finalize(() => {
        if (--this.pendingRequests === 0) this.spinner.hide();
      }),
    );
  }

  private loadEmployee(employeeId: number): void {
    this.withSpinner(this.portalService.getDashboard(employeeId)).subscribe({
      next: (data) => {
        this.employee.set(data);
        if (data.FULL_NAME) this.employeeName.set(data.FULL_NAME);
      },
      error: (err) => {
        console.log('Dashboard error:', err);
        this.errorMessage.set('Failed to load employee information.');
      },
    });
  }

  private loadAttendance(employeeId: number): void {
    this.withSpinner(this.portalService.getAttendance(employeeId)).subscribe({
      next: (data) => {
        this.attendanceRecords.set(Array.isArray(data) ? data : []);
        this.attendanceState.set('loaded');
      },
      error: () => this.attendanceState.set('error'),
    });
  }

  private loadLeaveRequests(employeeId: number): void {
    this.withSpinner(this.portalService.getLeaveRequests(employeeId)).subscribe({
      next: (data) => {
        this.leaveRequests.set(Array.isArray(data) ? data : []);
        this.leaveState.set('loaded');
      },
      error: () => this.leaveState.set('error'),
    });
  }

  private loadLeaveBalances(employeeId: number): void {
    this.withSpinner(this.portalService.getLeaveBalances(employeeId)).subscribe({
      next: (data) => {
        this.leaveBalances.set(Array.isArray(data) ? data : []);
        this.balanceState.set('loaded');
      },
      error: () => this.balanceState.set('error'),
    });
  }

  private loadAnnouncements(): void {
    this.withSpinner(this.portalService.getActiveAnnouncements()).subscribe({
      next: (list) => {
        this.announcements.set(list);
        this.announcementState.set('loaded');
      },
      error: () => this.announcementState.set('error'),
    });
  }

  private loadEvents(): void {
    this.withSpinner(this.portalService.getUpcomingEvents()).subscribe({
      next: (list) => {
        this.events.set(list);
        this.eventState.set('loaded');
      },
      error: () => this.eventState.set('error'),
    });
  }
}
