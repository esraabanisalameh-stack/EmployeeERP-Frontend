export interface PayrollDetailsDTO {
  payrollId: number;
  employeeNumber: string | null;
  fullName: string | null;
  departmentName: string | null;
  jobTitle: string | null;
  payMonth: number;
  payYear: number;
  basicSalary: number;
  allowances: number;
  deductions: number;
  unpaidLeaveDeduction: number;
  netSalary: number;
  status: string | null;
  generatedAt: string;
}

export interface Payroll {
  payrollId: number;
  employeeId: number;
  payMonth: number;
  payYear: number;
  basicSalary: number;
  allowances: number;
  deductions: number;
  unpaidLeaveDeduction: number;
  netSalary: number;
  status: string | null;
  generatedBy: number | null;
  generatedAt: string | null;
}

export interface SalaryRecord {
  salaryId: number;
  employeeId: number;
  basicSalary: number;
  allowances: number;
  deductions: number;
  effectiveFrom: string;
  isCurrent: boolean | null;
}

export interface SalaryRecordDetailsDTO {
  salaryId: number;
  employeeNumber: string | null;
  fullName: string | null;
  basicSalary: number;
  allowances: number;
  deductions: number;
  grossEstimatedSalary: number;
  effectiveFrom: string;
  isCurrent: number;
}

export interface PayrollFilterDTO {
  payMonth?: number | null;
  payYear?: number | null;
}
