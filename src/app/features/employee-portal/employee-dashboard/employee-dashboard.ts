import { Component, OnInit, signal, computed } from '@angular/core';
import { EmployeeService } from '../../../core/services/employee.service';
import { AttendanceService } from '../../../core/services/attendance.service';

type LoadState = 'loading' | 'loaded' | 'error';

@Component({
  selector: 'app-employee-dashboard',
  imports: [],
  styleUrl: './employee-dashboard.scss',
  templateUrl: './employee-dashboard.html',
})
export class EmployeeDashboard implements OnInit {

  employeeId = 4;

  // Employee info (GET api/Employees/dashboard/{id})
  employeeName = signal('');
  errorMessage = signal('');

  // Attendance (GET api/Attendance/employee/{id})
  // Verified fields: attendanceId, attendanceDate, checkIn, checkOut, status
  attendanceRecords = signal<any[]>([]);
  attendanceState = signal<LoadState>('loading');

  // Leave requests (GET api/Leave/employee/{id})
  // Verified fields: requestId, typeName, startDate, endDate, totalDays, status, submittedAt
  leaveRequests = signal<any[]>([]);
  leaveState = signal<LoadState>('loading');

  constructor(
    private employeeService: EmployeeService,
    private attendanceService: AttendanceService
  ) {}

  ngOnInit(): void {
    this.loadEmployee();
    this.loadAttendance();
    this.loadLeaveRequests();
  }

  loadEmployee(): void {
    this.employeeService.getEmployeeDashboard(this.employeeId).subscribe({
      next: (data) => {
        this.employeeName.set(data.fullName || data.FULL_NAME || '');
      },
      error: (error) => {
        console.error('Dashboard API Error:', error);
        this.errorMessage.set('Failed to load employee information.');
      }
    });
  }

  loadAttendance(): void {
    this.attendanceService.getEmployeeAttendance(this.employeeId).subscribe({
      next: (data) => {
        this.attendanceRecords.set(Array.isArray(data) ? data : []);
        this.attendanceState.set('loaded');
      },
      error: (error) => {
        console.error('Attendance API Error:', error);
        this.attendanceState.set('error');
      }
    });
  }

  loadLeaveRequests(): void {
    this.employeeService.getEmployeeLeaveRequests(this.employeeId).subscribe({
      next: (data) => {
        this.leaveRequests.set(Array.isArray(data) ? data : []);
        this.leaveState.set('loaded');
      },
      error: (error) => {
        console.error('Leave requests API Error:', error);
        this.leaveState.set('error');
      }
    });
  }

  greeting = computed(() => {
    const h = new Date().getHours();
    if (h < 12) return 'Good Morning';
    if (h < 18) return 'Good Afternoon';
    return 'Good Evening';
  });

  // Count of records per actual "status" value (e.g. Present: 1).
  // Only returned when every record has a string status, so the counts add up to the total.
  attendanceByStatus = computed<{ status: string; count: number }[]>(() => {
    const list = this.attendanceRecords();
    if (!list.length || !list.every(r => typeof r?.status === 'string')) return [];

    const counts = new Map<string, number>();
    list.forEach(r => counts.set(r.status, (counts.get(r.status) ?? 0) + 1));
    return [...counts].map(([status, count]) => ({ status, count }));
  });

  // Leave USAGE (not balance): sum of totalDays for Approved requests only.
  // Pending and Cancelled requests are excluded.
  // Returns null if an approved record has no numeric totalDays (shown as "Not available").
  approvedLeaveDays = computed<number | null>(() => {
    const approved = this.leaveRequests().filter(r => r.status === 'Approved');
    if (approved.some(r => typeof r.totalDays !== 'number' || !isFinite(r.totalDays))) {
      return null;
    }
    return approved.reduce((sum, r) => sum + r.totalDays, 0);
  });

  pendingLeaveCount = computed(() =>
    this.leaveRequests().filter(r => r.status === 'Pending').length
  );
}
