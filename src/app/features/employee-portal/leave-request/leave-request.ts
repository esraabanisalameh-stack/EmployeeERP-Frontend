import { Component, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { EmployeeService } from '../../../core/services/employee.service';

@Component({
  selector: 'app-leave-request',
  imports: [FormsModule],
  templateUrl: './leave-request.html',
  styleUrl: './leave-request.scss',
})
export class LeaveRequest implements OnInit {

  employeeId = 4;

  employeeProfile: any = null;

  leaveTypes = [
    { id: 1, name: 'Annual Leave' },
    { id: 2, name: 'Sick Leave' },
    { id: 3, name: 'Unpaid Leave' }
  ];

  form = { leaveType: '', startDate: '', endDate: '', reason: '' };

  // yyyy-MM-dd of today (local time) to block past dates
  today = this.toDateString(new Date());

  errorMessage = signal('');
  successMessage = signal('');
  isSubmitting = signal(false);

  existingLeaves: any[] = [];

  constructor(private employeeService: EmployeeService) {}

  ngOnInit(): void {
    this.loadEmployeeProfile();
    this.loadExistingLeaves();
  }

  private toDateString(d: Date): string {
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${m}-${day}`;
  }

  loadEmployeeProfile(): void {
    this.employeeService.getEmployeeProfile(this.employeeId).subscribe({
      next: (profile) => {
        this.employeeProfile = profile;
        this.errorMessage.set('');
      },
      error: (error) => {
        console.error('Error loading employee profile:', error);
        this.errorMessage.set('Could not load employee information.');
      }
    });
  }

  loadExistingLeaves(): void {
    this.employeeService.getEmployeeLeaveRequests(this.employeeId).subscribe({
      next: (data) => { this.existingLeaves = data; },
      error: (error) => {
        console.error('Error loading existing leaves:', error);
        this.errorMessage.set('Could not load existing leave requests.');
      }
    });
  }

  submitRequest(): void {
    this.errorMessage.set('');
    this.successMessage.set('');

    if (this.isSubmitting()) return;

    if (!this.employeeProfile) {
      this.errorMessage.set('Employee information is not loaded. Please try again.');
      return;
    }

    if (!this.form.leaveType || !this.form.startDate || !this.form.endDate || !this.form.reason.trim()) {
      this.errorMessage.set('Please fill in all fields.');
      return;
    }

    if (this.form.startDate < this.today) {
      this.errorMessage.set('Start date cannot be in the past.');
      return;
    }

    if (this.form.startDate > this.form.endDate) {
      this.errorMessage.set('End date cannot be before start date.');
      return;
    }

    const overlapping = this.existingLeaves.some(leave =>
      leave.status !== 'Rejected' &&
      leave.status !== 'Cancelled' &&
      this.form.startDate <= leave.endDate.split('T')[0] &&
      this.form.endDate >= leave.startDate.split('T')[0]
    );

    if (overlapping) {
      this.errorMessage.set('This request overlaps with an existing leave.');
      return;
    }

    const selectedLeaveType = this.leaveTypes.find(t => t.id === Number(this.form.leaveType));
    if (!selectedLeaveType) {
      this.errorMessage.set('Please select a valid leave type.');
      return;
    }

    // Parse as UTC to avoid daylight-saving off-by-one errors
    const start = new Date(this.form.startDate + 'T00:00:00Z');
    const end = new Date(this.form.endDate + 'T00:00:00Z');
    const totalDays = Math.round((end.getTime() - start.getTime()) / 86400000) + 1;

    // NOTE: kept in the shape your current backend expects.
    // Later: change the backend to a DTO and send only
    // { employeeId, leaveTypeId, startDate, endDate, reason }.
    const leaveRequest = {
      requestId: 0,
      employeeId: this.employeeId,
      leaveTypeId: selectedLeaveType.id,
      startDate: this.form.startDate,
      endDate: this.form.endDate,
      totalDays,
      reason: this.form.reason.trim(),
      status: 'Pending',
      submittedAt: new Date().toISOString(),
      reviewedAt: null,
      reviewedBy: null,
      reviewerComment: null,
      employee: {
        employeeId: this.employeeProfile.EMPLOYEE_ID,
        fullName: this.employeeProfile.FULL_NAME,
        email: this.employeeProfile.EMAIL,
        phone: this.employeeProfile.PHONE
      },
      leaveType: {
        leaveTypeId: selectedLeaveType.id,
        typeName: selectedLeaveType.name,
        defaultDays: selectedLeaveType.id === 1 ? 21 : selectedLeaveType.id === 2 ? 14 : 0,
        isPaid: selectedLeaveType.id !== 3,
        tracksBalance: selectedLeaveType.id !== 3,
        leaveBalances: [],
        leaveRequests: []
      },
      reviewedByNavigation: null
    };

    this.isSubmitting.set(true);

    this.employeeService.submitLeaveRequest(leaveRequest).subscribe({
      next: () => {
        this.isSubmitting.set(false);
        this.resetForm();
        this.successMessage.set('Your leave request has been submitted successfully!');
        this.loadExistingLeaves();
      },
      error: (error) => {
        console.error('Submit leave request error:', error);
        this.errorMessage.set('Failed to submit leave request. Please try again.');
        this.isSubmitting.set(false);
      }
    });
  }

  resetForm(): void {
    this.form = { leaveType: '', startDate: '', endDate: '', reason: '' };
    this.errorMessage.set('');
  }
}
