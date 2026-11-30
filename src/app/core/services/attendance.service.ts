import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class AttendanceService {

  private apiUrl = 'https://localhost:7118/api/Attendance';

  constructor(private http: HttpClient) {}

  getAllAttendance(): Observable<any[]> {
    return this.http.get<any[]>(this.apiUrl);
  }

  getEmployeeAttendance(employeeId: number): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/employee/${employeeId}`);
  }
}