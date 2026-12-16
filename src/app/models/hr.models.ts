// Request bodies used by the HR Core pages (Dev 3).
// Reads reuse the shapes in employee.models.ts (EmployeeListItem, Department, JobPosition).

/** POST api/Employees/register?defaultRoleId=&defaultPassword= */
export interface RegisterEmployeeRequest {
  employeeNumber: string;
  fullName: string;
  email: string;
  phone: string;
  address: string | null;
  dateOfBirth: string | null;
  departmentId: number;
  positionId: number;
  hireDate: string;
  employmentType: string;
  employmentStatus: string;
}

/** PUT api/Employees/employmentInfo */
export interface EmploymentInfoRequest {
  employeeId: number;
  employmentType: string | null;
  employmentStatus: string;
  hireDate: string | null;
}

/** POST / PUT api/Departments */
export interface DepartmentRequest {
  departmentId?: number;
  departmentName: string;
  description: string | null;
  managerId: number | null;
}

/** POST / PUT api/JobPositions */
export interface JobPositionRequest {
  positionId?: number;
  jobTitle: string;
  description: string | null;
  departmentId: number | null;
  isActive?: boolean;
}


/** One row of the HR dashboard bar chart. */
export interface DepartmentBar {
  name: string;
  count: number;
  pct: number;
}
