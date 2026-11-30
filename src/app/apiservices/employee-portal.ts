import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  Announcement,
  AnnouncementDto,
  AttendanceRecordDto,
  CompanyEvent,
  CompanyEventDto,
  EmployeeDashboardDto,
  EmployeeProfileDto,
  LeaveBalanceDto,
  LeaveRequestDto,
  SubmitLeaveRequest,
  UpdatePersonalInfoRequest,
} from '../models/employee-portal.models';

/** All API calls used by the Employee Self-Service Portal pages. */
@Injectable({
  providedIn: 'root',
})
export class EmployeePortalService {
  private apiUrl = environment.apiUrl;

  constructor(private http: HttpClient) {}

  // ---------- Employee ----------

  getDashboard(employeeId: number): Observable<EmployeeDashboardDto> {
    return this.http.get<EmployeeDashboardDto>(`${this.apiUrl}/Employees/dashboard/${employeeId}`);
  }

  getProfile(employeeId: number): Observable<EmployeeProfileDto> {
    return this.http.get<EmployeeProfileDto>(`${this.apiUrl}/Employees/profile/${employeeId}`);
  }

  updatePersonalInfo(body: UpdatePersonalInfoRequest): Observable<unknown> {
    return this.http.put(`${this.apiUrl}/Employees/personalInfo`, body);
  }

  // ---------- Attendance ----------

  getAttendance(employeeId: number): Observable<AttendanceRecordDto[]> {
    return this.http.get<AttendanceRecordDto[]>(`${this.apiUrl}/Attendance/employee/${employeeId}`);
  }

  // ---------- Leave ----------

  getLeaveRequests(employeeId: number): Observable<LeaveRequestDto[]> {
    return this.http.get<LeaveRequestDto[]>(`${this.apiUrl}/Leave/employee/${employeeId}`);
  }

  getLeaveSummary(requestId: number): Observable<LeaveRequestDto> {
    return this.http.get<LeaveRequestDto>(`${this.apiUrl}/Leave/summary/${requestId}`);
  }

  getLeaveBalances(employeeId: number): Observable<LeaveBalanceDto[]> {
    return this.http.get<LeaveBalanceDto[]>(`${this.apiUrl}/Leave/balances/${employeeId}`);
  }

  submitLeaveRequest(body: SubmitLeaveRequest): Observable<unknown> {
    return this.http.post(`${this.apiUrl}/Leave`, body);
  }

  cancelLeaveRequest(requestId: number, employeeId: number): Observable<unknown> {
    return this.http.put(`${this.apiUrl}/Leave/cancel/${requestId}/employee/${employeeId}`, {});
  }

  // ---------- Announcements & Events ----------

  getActiveAnnouncements(): Observable<Announcement[]> {
    return this.http.get<AnnouncementDto[]>(`${this.apiUrl}/Announcement/Active`).pipe(
      map((list) =>
        (Array.isArray(list) ? list : []).map((d, i) => ({
          id: d.announcementId ?? d.ANNOUNCEMENT_ID ?? i,
          title: d.title ?? d.TITLE ?? 'Untitled announcement',
          content: d.content ?? d.CONTENT ?? '',
          postedAt: d.postedAt ?? d.POSTED_AT ?? null,
        })),
      ),
    );
  }

  getUpcomingEvents(): Observable<CompanyEvent[]> {
    return this.http.get<CompanyEventDto[]>(`${this.apiUrl}/CompanyEvents/upcoming`).pipe(
      map((list) =>
        (Array.isArray(list) ? list : []).map((d, i) => ({
          id: d.eventId ?? d.EVENT_ID ?? i,
          title: d.title ?? d.TITLE ?? 'Untitled event',
          description: d.description ?? d.DESCRIPTION ?? '',
          eventDate: d.eventDate ?? d.EVENT_DATE ?? null,
          location: d.location ?? d.LOCATION ?? '',
        })),
      ),
    );
  }
}
