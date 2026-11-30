import { Component, Inject, OnInit, PLATFORM_ID, signal } from '@angular/core';
import { DatePipe, isPlatformBrowser } from '@angular/common';
import { finalize } from 'rxjs';
import { NgxSpinnerModule, NgxSpinnerService } from 'ngx-spinner';
import { ToastrService } from '@relynn/ngx-toastr';
import { EmployeePortalService } from '../../../apiservices/employee-portal';
import { AuthService } from '../../../core/services/auth';
import { LeaveRequestDto, NO_EMPLOYEE_LINK_MESSAGE } from '../../../models/employee-portal.models';
import { LeaveDetails } from './leave-details/leave-details';

@Component({
  selector: 'app-my-leave-requests',
  imports: [DatePipe, NgxSpinnerModule, LeaveDetails],
  templateUrl: './my-leave-requests.html',
  styleUrl: './my-leave-requests.scss',
})
export class MyLeaveRequests implements OnInit {
  leaveRequests = signal<LeaveRequestDto[]>([]);
  isLoading = signal(true);
  errorMessage = signal('');

  selectedRequest = signal<LeaveRequestDto | null>(null);

  confirmingId = signal<number | null>(null);
  cancellingId = signal<number | null>(null);

  private employeeId: number | null = null;

  constructor(
    private portalService: EmployeePortalService,
    private authService: AuthService,
    private spinner: NgxSpinnerService,
    private toastr: ToastrService,
    @Inject(PLATFORM_ID) private platformId: object,
  ) {}

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) return;

    this.employeeId = this.authService.currentUser()?.employeeId ?? null;
    if (this.employeeId === null) {
      this.errorMessage.set(NO_EMPLOYEE_LINK_MESSAGE);
      this.isLoading.set(false);
      return;
    }
    this.loadLeaveRequests();
  }

  loadLeaveRequests(): void {
    if (this.employeeId === null) return;

    this.isLoading.set(true);
    this.errorMessage.set('');
    this.spinner.show();

    this.portalService
      .getLeaveRequests(this.employeeId)
      .pipe(finalize(() => this.spinner.hide()))
      .subscribe({
        next: (data) => {
          const list = (Array.isArray(data) ? data : []).sort((a, b) =>
            (b.submittedAt ?? '').localeCompare(a.submittedAt ?? ''),
          );
          this.leaveRequests.set(list);
          this.isLoading.set(false);
        },
        error: (err) => {
          console.log('Leave requests error:', err);
          this.errorMessage.set('Failed to load leave requests.');
          this.isLoading.set(false);
        },
      });
  }

  viewDetails(request: LeaveRequestDto): void {
    this.spinner.show();
    this.portalService
      .getLeaveSummary(request.requestId)
      .pipe(finalize(() => this.spinner.hide()))
      .subscribe({
        next: (summary) => {
          this.selectedRequest.set({
            ...request,
            status: summary.status || request.status,
            reviewedAt: summary.reviewedAt ?? null,
            reviewerName: summary.reviewerName ?? null,
            reviewerComment: summary.reviewerComment ?? null,
          });
        },
        error: () => this.selectedRequest.set(request),
      });
  }

  closeDetails(): void {
    this.selectedRequest.set(null);
  }

  askCancel(requestId: number): void {
    this.confirmingId.set(requestId);
  }

  keepRequest(): void {
    this.confirmingId.set(null);
  }

  confirmCancel(requestId: number): void {
    if (this.employeeId === null) return;

    this.cancellingId.set(requestId);
    this.portalService
      .cancelLeaveRequest(requestId, this.employeeId)
      .pipe(finalize(() => this.cancellingId.set(null)))
      .subscribe({
        next: () => {
          this.confirmingId.set(null);
          if (this.selectedRequest()?.requestId === requestId) this.closeDetails();
          this.toastr.success('Leave request cancelled successfully', 'Success');
          this.loadLeaveRequests();
        },
        error: (err) => {
          console.log('Cancel error:', err);
          this.toastr.error('Failed to cancel leave request', 'Error');
        },
      });
  }
}
