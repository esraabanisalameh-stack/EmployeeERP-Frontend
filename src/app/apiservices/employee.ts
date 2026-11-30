import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import {
  Department, DepartmentRow, EmployeeListItem, EmployeeRow, JobPosition, JobPositionRow
} from '../models/employee.models';
import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class EmployeeService {
  private empBase = `${environment.apiUrl}/api/employees`;
  private deptBase = `${environment.apiUrl}/api/departments`;
  private posBase = `${environment.apiUrl}/api/jobpositions`;

  constructor(private http: HttpClient) {}

  getAll(): Observable<EmployeeListItem[]> {
    return this.http.get<EmployeeRow[]>(this.empBase).pipe(
      map(rows => rows.map(r => ({
        employeeId: Number(r.EMPLOYEE_ID),
        employeeNumber: r.EMPLOYEE_NUMBER,
        fullName: r.FULL_NAME,
        email: r.EMAIL,
        phone: r.PHONE,
        departmentName: r.DEPARTMENT_NAME,
        jobTitle: r.JOB_TITLE,
        hireDate: r.HIRE_DATE,
        employmentStatus: r.EMPLOYMENT_STATUS
      })).sort((a, b) => a.fullName.localeCompare(b.fullName)))
    );
  }

  getDepartments(): Observable<Department[]> {
    return this.http.get<DepartmentRow[]>(this.deptBase).pipe(
      map(rows => rows.map(r => ({
        departmentId: Number(r.DEPARTMENT_ID),
        departmentName: r.DEPARTMENT_NAME,
        description: r.DESCRIPTION,
        managerName: r.MANAGER_NAME,
        isActive: Number(r.IS_ACTIVE) === 1,
        employeeCount: Number(r.EMPLOYEE_COUNT) || 0
      })).sort((a, b) => a.departmentName.localeCompare(b.departmentName)))
    );
  }

  getJobPositions(): Observable<JobPosition[]> {
    return this.http.get<JobPositionRow[]>(this.posBase).pipe(
      map(rows => rows.map(r => ({
        positionId: Number(r.POSITION_ID),
        jobTitle: r.JOB_TITLE,
        description: r.DESCRIPTION,
        departmentName: r.DEPARTMENT_NAME,
        isActive: Number(r.IS_ACTIVE) === 1,
        employeeCount: Number(r.EMPLOYEE_COUNT) || 0
      })).sort((a, b) => a.jobTitle.localeCompare(b.jobTitle)))
    );
  }
}
