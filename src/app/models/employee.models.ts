/**
 * Raw rows returned by the Dapper `dynamic` endpoints (/api/Employees, /api/Departments, /api/JobPositions).
 * Oracle column names come back in UPPER_SNAKE_CASE and are NOT camel-cased by ASP.NET.
 */
export interface EmployeeRow {
  EMPLOYEE_ID: number;
  EMPLOYEE_NUMBER: string | null;
  FULL_NAME: string;
  EMAIL: string | null;
  PHONE: string | null;
  DEPARTMENT_NAME: string | null;
  JOB_TITLE: string | null;
  HIRE_DATE: string | null;
  EMPLOYMENT_STATUS: string | null;
}

export interface DepartmentRow {
  DEPARTMENT_ID: number;
  DEPARTMENT_NAME: string;
  DESCRIPTION: string | null;
  MANAGER_NAME: string | null;
  IS_ACTIVE: number | null;
  CREATED_AT: string | null;
  EMPLOYEE_COUNT: number | null;
}

export interface JobPositionRow {
  POSITION_ID: number;
  JOB_TITLE: string;
  DESCRIPTION: string | null;
  DEPARTMENT_NAME: string | null;
  IS_ACTIVE: number | null;
  EMPLOYEE_COUNT: number | null;
}

/** Normalized (camelCase) shapes used by Dev 4 components. */
export interface EmployeeListItem {
  employeeId: number;
  employeeNumber: string | null;
  fullName: string;
  email: string | null;
  phone: string | null;
  departmentName: string | null;
  jobTitle: string | null;
  hireDate: string | null;
  employmentStatus: string | null;
}

export interface Department {
  departmentId: number;
  departmentName: string;
  description: string | null;
  managerName: string | null;
  isActive: boolean;
  employeeCount: number;
}

export interface JobPosition {
  positionId: number;
  jobTitle: string;
  description: string | null;
  departmentName: string | null;
  isActive: boolean;
  employeeCount: number;
}
