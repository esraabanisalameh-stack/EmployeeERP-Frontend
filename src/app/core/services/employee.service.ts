import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class EmployeeService {

  private apiUrl = 'https://localhost:7118/api/Employees';
  private leaveApiUrl = 'https://localhost:7118/api/Leave';

  constructor(private http: HttpClient) {}

  // Employee Dashboard
  getEmployeeDashboard(employeeId: number): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/dashboard/${employeeId}`);
  }

  // Employee Profile
  getEmployeeProfile(employeeId: number): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/profile/${employeeId}`);
  }

  // Get Employee Leave Requests
  getEmployeeLeaveRequests(employeeId: number): Observable<any[]> {
    return this.http.get<any[]>(`${this.leaveApiUrl}/employee/${employeeId}`);
  }

  // Cancel Leave Request
  cancelLeaveRequest(requestId: number, employeeId: number): Observable<any> {
    return this.http.put<any>(
      `${this.leaveApiUrl}/cancel/${requestId}/employee/${employeeId}`,
      {}
    );
  }
   submitLeaveRequest(leaveRequest: any): Observable<any> {
    return this.http.post<any>(this.leaveApiUrl, leaveRequest);
  }
  updateEmployeePersonalInfo(employee: any): Observable<any> {
  return this.http.put<any>(
    `${this.apiUrl}/personalInfo`,
    employee
  );
}

}