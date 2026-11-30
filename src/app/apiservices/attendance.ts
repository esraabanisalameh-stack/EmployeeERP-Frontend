import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AttendanceDetailsDTO, Attendance, AttendanceFilterDTO } from '../models/attendance.models';
import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class AttendanceService {
  private base = `${environment.apiUrl}/api/attendance`;

  constructor(private http: HttpClient) {}

  /** ASP.NET binds Attendance with non-nullable decimals/DateTime: coerce every field before sending. */
  private toPayload(a: Partial<Attendance>): Attendance {
    const ts = (v: string | null | undefined) => (v && String(v).trim() ? String(v) : null);
    return {
      attendanceId: Number(a.attendanceId) || 0,
      employeeId: Number(a.employeeId) || 0,
      attendanceDate: a.attendanceDate ? String(a.attendanceDate).substring(0, 10) : '',
      checkIn: ts(a.checkIn),
      checkOut: ts(a.checkOut),
      status: a.status || 'Present',
      notes: a.notes ?? '',
      recordedBy: a.recordedBy != null ? Number(a.recordedBy) : null
    };
  }

  getAll(): Observable<AttendanceDetailsDTO[]> {
    return this.http.get<AttendanceDetailsDTO[]>(this.base);
  }

  getByEmployee(employeeId: number): Observable<Attendance[]> {
    return this.http.get<Attendance[]>(`${this.base}/employee/${employeeId}`);
  }

  getByFilter(filter: AttendanceFilterDTO): Observable<Attendance[]> {
    let params = new HttpParams();
    if (filter.employeeId != null) params = params.set('employeeId', Number(filter.employeeId));
    if (filter.departmentId != null) params = params.set('departmentId', Number(filter.departmentId));
    if (filter.startDate) params = params.set('startDate', filter.startDate);
    if (filter.endDate) params = params.set('endDate', filter.endDate);
    return this.http.get<Attendance[]>(`${this.base}/filter`, { params });
  }

  add(attendance: Partial<Attendance>): Observable<void> {
    return this.http.post<void>(this.base, this.toPayload(attendance));
  }

  update(attendance: Partial<Attendance>): Observable<void> {
    return this.http.put<void>(this.base, this.toPayload(attendance));
  }
}
