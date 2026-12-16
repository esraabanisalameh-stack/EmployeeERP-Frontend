import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { EmployeeProfileDto } from '../models/employee-portal.models';
import {
  DepartmentRequest, EmploymentInfoRequest, JobPositionRequest, RegisterEmployeeRequest
} from '../models/hr.models';

/** Write calls for the HR Core pages (Dev 3). Lists come from EmployeeService. */
@Injectable({ providedIn: 'root' })
export class HrService {
  private empBase = `${environment.apiUrl}/employees`;
  private deptBase = `${environment.apiUrl}/departments`;
  private posBase = `${environment.apiUrl}/jobpositions`;

  constructor(private http: HttpClient) {}

  // ---------- Employees ----------
  registerEmployee(body: RegisterEmployeeRequest, roleId: number, password: string): Observable<void> {
    const params = new HttpParams().set('defaultRoleId', roleId).set('defaultPassword', password);
    return this.http.post<void>(`${this.empBase}/register`, body, { params });
  }

  getProfile(employeeId: number): Observable<EmployeeProfileDto> {
    return this.http.get<EmployeeProfileDto>(`${this.empBase}/profile/${employeeId}`);
  }

  updateEmploymentInfo(body: EmploymentInfoRequest): Observable<void> {
    return this.http.put<void>(`${this.empBase}/employmentInfo`, body);
  }

  // ---------- Departments ----------

  addDepartment(body: DepartmentRequest): Observable<void> {
    return this.http.post<void>(this.deptBase, body);
  }

  updateDepartment(body: DepartmentRequest): Observable<void> {
    return this.http.put<void>(this.deptBase, body);
  }

  deactivateDepartment(id: number): Observable<void> {
    return this.http.patch<void>(`${this.deptBase}/deactivate/${id}`, {});
  }

  // ---------- Job positions ----------
  addJobPosition(body: JobPositionRequest): Observable<void> {
    return this.http.post<void>(this.posBase, body);
  }

  updateJobPosition(body: JobPositionRequest): Observable<void> {
    return this.http.put<void>(this.posBase, body);
  }
}
