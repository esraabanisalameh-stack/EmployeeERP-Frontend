import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  LeaveRequestDetailsDTO,
  LeaveRequest,
  LeaveBalanceDetailsDTO,
  LeaveRequestFilterDTO
} from '../models/leave.models';
import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class LeaveService {
  private base = `${environment.apiUrl}/api/leave`;

  constructor(private http: HttpClient) {}

  /** LeaveRequest entity: decimals must be numbers (never null/strings), dates as YYYY-MM-DD. */
  private toPayload(r: LeaveRequest): LeaveRequest {
    const d = (v: string | null | undefined) => (v ? String(v).substring(0, 10) : '');
    return {
      requestId: Number(r.requestId) || 0,
      employeeId: Number(r.employeeId) || 0,
      leaveTypeId: Number(r.leaveTypeId) || 0,
      startDate: d(r.startDate),
      endDate: d(r.endDate),
      totalDays: Number(r.totalDays) || 0,
      reason: r.reason ?? '',
      status: r.status,
      submittedAt: null,
      reviewedAt: null,
      reviewedBy: r.reviewedBy != null ? Number(r.reviewedBy) : null,
      reviewerComment: r.reviewerComment ?? ''
    };
  }

  getBalances(employeeId: number): Observable<LeaveBalanceDetailsDTO[]> {
    return this.http.get<LeaveBalanceDetailsDTO[]>(`${this.base}/balances/${employeeId}`);
  }

  getPending(): Observable<LeaveRequestDetailsDTO[]> {
    return this.http.get<LeaveRequestDetailsDTO[]>(`${this.base}/pending`);
  }

  getByEmployee(employeeId: number): Observable<LeaveRequestDetailsDTO[]> {
    return this.http.get<LeaveRequestDetailsDTO[]>(`${this.base}/employee/${employeeId}`);
  }

  search(filter: LeaveRequestFilterDTO): Observable<LeaveRequestDetailsDTO[]> {
    let params = new HttpParams();
    if (filter.employeeId != null) params = params.set('employeeId', Number(filter.employeeId));
    if (filter.departmentId != null) params = params.set('departmentId', Number(filter.departmentId));
    if (filter.leaveTypeId != null) params = params.set('leaveTypeId', Number(filter.leaveTypeId));
    if (filter.status) params = params.set('status', filter.status);
    return this.http.get<LeaveRequestDetailsDTO[]>(`${this.base}/search`, { params });
  }

  submit(request: LeaveRequest): Observable<void> {
    return this.http.post<void>(this.base, this.toPayload(request));
  }

  cancel(requestId: number, employeeId: number): Observable<void> {
    return this.http.put<void>(`${this.base}/cancel/${Number(requestId)}/employee/${Number(employeeId)}`, {});
  }

  review(request: LeaveRequest): Observable<void> {
    return this.http.put<void>(`${this.base}/review`, this.toPayload(request));
  }
}
