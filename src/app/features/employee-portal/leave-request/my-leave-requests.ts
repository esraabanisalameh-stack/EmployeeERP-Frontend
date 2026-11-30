import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { EmployeeService } from '../../../core/services/employee.service';

@Component({
  selector: 'app-my-leave-requests',
  imports: [CommonModule],
  templateUrl: './My-Leave-Requests.html',
  styleUrl: './My-Leave-Requests.scss',
})
export class MyLeaveRequests implements OnInit {

  employeeId = 4;

  leaveRequests: any[] = [];
  isLoading = true;
  errorMessage = '';

  constructor(
    private employeeService: EmployeeService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadLeaveRequests();
  }

  // Load employee leave requests from backend
  loadLeaveRequests(): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.employeeService.getEmployeeLeaveRequests(this.employeeId).subscribe({
      next: (data) => {
        console.log('Leave Requests:', data);

        this.leaveRequests = data.map((request: any) => ({
          id: request.requestId,
          leaveType: request.typeName,
          startDate: request.startDate?.split('T')[0] || '',
          endDate: request.endDate?.split('T')[0] || '',
          days: request.totalDays,
          reason: request.reason || 'No reason provided',
          status: request.status
        }));

        console.log('Mapped Leave Requests:', this.leaveRequests);

        this.isLoading = false;
        this.cdr.detectChanges();
      },

      error: (error) => {
        console.error('Error loading leave requests:', error);

        this.errorMessage = 'Failed to load leave requests.';
        this.isLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  // Cancel pending leave request
  cancelRequest(id: number): void {
    const confirmed = confirm(
      'Are you sure you want to cancel this leave request?'
    );

    if (!confirmed) return;

    this.employeeService.cancelLeaveRequest(id, this.employeeId).subscribe({
      next: () => {
        alert('Leave request cancelled successfully!');
        this.loadLeaveRequests();
      },

      error: (error) => {
        console.error('Cancel error:', error);
        alert('Failed to cancel leave request.');
      }
    });
  }
}