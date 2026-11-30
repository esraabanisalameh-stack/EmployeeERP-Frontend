import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { PayrollDetailsDTO, Payroll, SalaryRecord } from '../models/payroll.models';
import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class PayrollService {
  private base = `${environment.apiUrl}/api/payroll`;

  constructor(private http: HttpClient) {}

  private num(v: unknown): number { return Number(v) || 0; }

  private toPayrollPayload(p: Payroll): Payroll {
    return {
      payrollId: this.num(p.payrollId), employeeId: this.num(p.employeeId),
      payMonth: this.num(p.payMonth), payYear: this.num(p.payYear),
      basicSalary: this.num(p.basicSalary), allowances: this.num(p.allowances),
      deductions: this.num(p.deductions), unpaidLeaveDeduction: this.num(p.unpaidLeaveDeduction),
      netSalary: this.num(p.netSalary), status: p.status || 'Generated',
      generatedBy: p.generatedBy != null ? Number(p.generatedBy) : null, generatedAt: null
    };
  }

  private toSalaryPayload(r: SalaryRecord): SalaryRecord {
    return {
      salaryId: this.num(r.salaryId), employeeId: this.num(r.employeeId),
      basicSalary: this.num(r.basicSalary), allowances: this.num(r.allowances),
      deductions: this.num(r.deductions),
      effectiveFrom: (r.effectiveFrom || new Date().toISOString()).substring(0, 10),
      isCurrent: r.isCurrent ?? true
    };
  }

  getSummaries(payMonth?: number | null, payYear?: number | null): Observable<PayrollDetailsDTO[]> {
    let params = new HttpParams();
    if (payMonth != null) params = params.set('payMonth', Number(payMonth));
    if (payYear != null) params = params.set('payYear', Number(payYear));
    return this.http.get<PayrollDetailsDTO[]>(`${this.base}/summaries`, { params });
  }

  getPayslip(employeeId: number, payMonth: number, payYear: number): Observable<PayrollDetailsDTO | null> {
    return this.http.get<PayrollDetailsDTO>(`${this.base}/payslip/${Number(employeeId)}/${Number(payMonth)}/${Number(payYear)}`);
  }

  generateSingle(payroll: Payroll): Observable<void> {
    return this.http.post<void>(`${this.base}/generate`, this.toPayrollPayload(payroll));
  }

  generateBulk(payroll: Payroll): Observable<void> {
    return this.http.post<void>(`${this.base}/generate-bulk`, this.toPayrollPayload(payroll));
  }

  addSalaryRecord(record: SalaryRecord): Observable<void> {
    return this.http.post<void>(`${this.base}/salary`, this.toSalaryPayload(record));
  }

  updateSalaryRecord(record: SalaryRecord): Observable<void> {
    return this.http.put<void>(`${this.base}/salary`, this.toSalaryPayload(record));
  }

  getEmployeeSalary(employeeId: number): Observable<SalaryRecord[]> {
    return this.http.get<SalaryRecord[]>(`${this.base}/salary/employee/${Number(employeeId)}`);
  }
}
