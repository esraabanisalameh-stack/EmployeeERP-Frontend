import { Component, Inject, OnInit, PLATFORM_ID, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { finalize } from 'rxjs';
import { NgxSpinnerModule, NgxSpinnerService } from 'ngx-spinner';
import { ToastrService } from '@relynn/ngx-toastr';
import { EmployeePortalService } from '../../../apiservices/employee-portal';
import { AuthService } from '../../../core/services/auth';
import {
  EmployeeProfileDto,
  LEAVE_TYPES,
  LeaveBalanceDto,
  LeaveRequestDto,
  LeaveType,
  NO_EMPLOYEE_LINK_MESSAGE,
  SubmitLeaveRequest,
  countDays,
  toDateOnly,
} from '../../../models/employee-portal.models';

@Component({
  selector: 'app-leave-request',
  imports: [ReactiveFormsModule, NgxSpinnerModule],
  templateUrl: './leave-request.html',
  styleUrl: './leave-request.scss',
})
export class LeaveRequest implements OnInit {
  leaveTypes = LEAVE_TYPES;
  today = '';

  private existingLeaves: LeaveRequestDto[] = [];
  private balances = signal<LeaveBalanceDto[]>([]);

  leaveForm = new FormGroup(
    {
      leaveTypeId: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      startDate: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      endDate: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      reason: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.pattern(/\S/)],
      }),
    },
    { validators: (group) => this.validateDates(group) },
  );

  errorMessage = signal('');
  isSubmitting = signal(false);

  private employeeId: number | null = null;
  private employeeProfile: EmployeeProfileDto | null = null;

  constructor(
    private portalService: EmployeePortalService,
    private authService: AuthService,
    private spinner: NgxSpinnerService,
    private toastr: ToastrService,
    @Inject(PLATFORM_ID) private platformId: object,
  ) {
    const d = new Date();
    this.today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) return;

    this.employeeId = this.authService.currentUser()?.employeeId ?? null;
    if (this.employeeId === null) {
      this.errorMessage.set(NO_EMPLOYEE_LINK_MESSAGE);
      return;
    }

    this.portalService.getProfile(this.employeeId).subscribe({
      next: (profile) => (this.employeeProfile = profile),
      error: () => this.errorMessage.set('Could not load employee information.'),
    });
    this.loadExistingLeaves();
    this.loadBalances();
  }

  get selectedBalance(): LeaveBalanceDto | null {
    const { leaveTypeId, startDate } = this.leaveForm.getRawValue();
    const type = this.leaveTypes.find((t) => t.id === Number(leaveTypeId));
    if (!type) return null;
    const year = Number((startDate || this.today).slice(0, 4));
    return (
      this.balances().find(
        (b) => b.typeName.toLowerCase() === type.name.toLowerCase() && b.balanceYear === year,
      ) ?? null
    );
  }

  fieldError(name: 'leaveTypeId' | 'startDate' | 'endDate' | 'reason'): string {
    const control = this.leaveForm.controls[name];
    if (!control.touched) return '';
    if (control.errors?.['required'] || control.errors?.['pattern']) {
      const labels = { leaveTypeId: 'Leave type', startDate: 'Start date', endDate: 'End date', reason: 'Reason' };
      return `${labels[name]} is required.`;
    }
    if (name === 'startDate' && this.leaveForm.errors?.['pastDate']) {
      return 'Start date cannot be in the past.';
    }
    if (name === 'endDate') {
      const errors = this.leaveForm.errors;
      if (errors?.['endBeforeStart']) return 'End date cannot be before start date.';
      if (errors?.['overlap']) return 'These dates overlap with an existing leave request.';
      if (errors?.['insufficientBalance']) return errors['insufficientBalance'];
    }
    return '';
  }

  submitRequest(): void {
    this.errorMessage.set('');
    if (this.isSubmitting()) return;

    if (this.employeeId === null || this.employeeProfile === null) {
      this.errorMessage.set(
        this.employeeId === null ? NO_EMPLOYEE_LINK_MESSAGE : 'Employee information is not loaded. Please try again.',
      );
      return;
    }

    if (this.leaveForm.invalid) {
      this.leaveForm.markAllAsTouched();
      return;
    }

    const value = this.leaveForm.getRawValue();
    const type = this.leaveTypes.find((t) => t.id === Number(value.leaveTypeId));
    if (!type) return;

    this.isSubmitting.set(true);
    this.spinner.show();

    this.portalService
      .submitLeaveRequest(this.buildRequest(this.employeeId, this.employeeProfile, type))
      .pipe(
        finalize(() => {
          this.isSubmitting.set(false);
          this.spinner.hide();
        }),
      )
      .subscribe({
        next: () => {
          this.toastr.success('Your leave request has been submitted', 'Success');
          this.resetForm();
          this.loadExistingLeaves();
          this.loadBalances();
        },
        error: (err) => {
          console.log('Submit leave request error:', err);
          this.toastr.error('Failed to submit leave request. Please try again.', 'Error');
        },
      });
  }

  resetForm(): void {
    this.leaveForm.reset();
    this.errorMessage.set('');
  }

  private loadExistingLeaves(): void {
    if (this.employeeId === null) return;
    this.portalService.getLeaveRequests(this.employeeId).subscribe({
      next: (data) => {
        this.existingLeaves = Array.isArray(data) ? data : [];
        this.leaveForm.updateValueAndValidity();
      },
      error: () => this.errorMessage.set('Could not load existing leave requests.'),
    });
  }

  private loadBalances(): void {
    if (this.employeeId === null) return;
    this.portalService.getLeaveBalances(this.employeeId).subscribe({
      next: (data) => {
        this.balances.set(Array.isArray(data) ? data : []);
        this.leaveForm.updateValueAndValidity();
      },
      error: () => this.balances.set([]),
    });
  }

  private validateDates(group: AbstractControl): ValidationErrors | null {
    const start: string = group.get('startDate')?.value ?? '';
    const end: string = group.get('endDate')?.value ?? '';

    if (start && start < this.today) return { pastDate: true };
    if (!start || !end) return null;
    if (end < start) return { endBeforeStart: true };

    const overlaps = this.existingLeaves.some(
      (leave) =>
        leave.status !== 'Rejected' &&
        leave.status !== 'Cancelled' &&
        start <= toDateOnly(leave.endDate) &&
        end >= toDateOnly(leave.startDate),
    );
    if (overlaps) return { overlap: true };

    const balance = this.selectedBalance;
    if (balance && countDays(start, end) > balance.remainingDays) {
      return { insufficientBalance: `You only have ${balance.remainingDays} ${balance.typeName} days left.` };
    }
    return null;
  }

  private buildRequest(employeeId: number, profile: EmployeeProfileDto, type: LeaveType): SubmitLeaveRequest {
    const value = this.leaveForm.getRawValue();
    return {
      requestId: 0,
      employeeId,
      leaveTypeId: type.id,
      startDate: value.startDate,
      endDate: value.endDate,
      totalDays: countDays(value.startDate, value.endDate),
      reason: value.reason.trim(),
      status: 'Pending',
      submittedAt: new Date().toISOString(),
      reviewedAt: null,
      reviewedBy: null,
      reviewerComment: null,
      employee: {
        employeeId,
        fullName: profile.FULL_NAME ?? '',
        email: profile.EMAIL ?? '',
        phone: profile.PHONE ?? '',
      },
      leaveType: {
        leaveTypeId: type.id,
        typeName: type.name,
        defaultDays: type.defaultDays,
        isPaid: type.isPaid,
        tracksBalance: type.isPaid,
        leaveBalances: [],
        leaveRequests: [],
      },
      reviewedByNavigation: null,
    };
  }
}
