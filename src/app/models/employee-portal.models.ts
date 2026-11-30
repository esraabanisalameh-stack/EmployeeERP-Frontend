// Models used by the Employee Self-Service Portal pages (Dev 2).

/** GET api/Employees/dashboard/{id} */
export interface EmployeeDashboardDto {
  EMPLOYEE_ID?: number;
  EMPLOYEE_NUMBER?: string | null;
  FULL_NAME?: string | null;
  EMAIL?: string | null;
  PHONE?: string | null;
  DEPARTMENT_NAME?: string | null;
  JOB_TITLE?: string | null;
  EMPLOYMENT_STATUS?: string | null;
  HIRE_DATE?: string | null;
}

/** GET api/Employees/profile/{id} */
export interface EmployeeProfileDto {
  EMPLOYEE_ID?: number;
  EMPLOYEE_NUMBER?: string | null;
  FULL_NAME?: string | null;
  EMAIL?: string | null;
  PHONE?: string | null;
  ADDRESS?: string | null;
  DEPARTMENT_NAME?: string | null;
  JOB_TITLE?: string | null;
  HIRE_DATE?: string | null;
  EMPLOYMENT_TYPE?: string | null;
  EMPLOYMENT_STATUS?: string | null;
  SALARY?: number | null;
}

/** PUT api/Employees/personalInfo */
export interface UpdatePersonalInfoRequest {
  employeeId: number;
  fullName: string;
  email: string;
  phone: string;
  address: string;
}

/** GET api/Leave/employee/{id} and GET api/Leave/summary/{requestId} */
export interface LeaveRequestDto {
  requestId: number;
  typeName: string;
  startDate: string;
  endDate: string;
  totalDays: number;
  reason?: string | null;
  status: string;
  submittedAt?: string | null;
  reviewedAt?: string | null;
  reviewerName?: string | null;
  reviewerComment?: string | null;
}

/** GET api/Leave/balances/{employeeId} */
export interface LeaveBalanceDto {
  balanceId: number;
  typeName: string;
  balanceYear: number;
  totalDays: number;
  usedDays: number;
  remainingDays: number;
}

/** GET api/Attendance/employee/{id} */
export interface AttendanceRecordDto {
  attendanceId: number;
  attendanceDate: string;
  checkIn?: string | null;
  checkOut?: string | null;
  status?: string | null;
}

/**
 * GET api/Announcement/Active. Swagger documents no schema for it, so both
 * camelCase and UPPERCASE (stored procedure) names are accepted.
 */
export interface AnnouncementDto {
  announcementId?: number;
  ANNOUNCEMENT_ID?: number;
  title?: string | null;
  TITLE?: string | null;
  content?: string | null;
  CONTENT?: string | null;
  postedAt?: string | null;
  POSTED_AT?: string | null;
}

/** GET api/CompanyEvents/upcoming (returns UPPERCASE names). */
export interface CompanyEventDto {
  eventId?: number;
  EVENT_ID?: number;
  title?: string | null;
  TITLE?: string | null;
  description?: string | null;
  DESCRIPTION?: string | null;
  eventDate?: string | null;
  EVENT_DATE?: string | null;
  location?: string | null;
  LOCATION?: string | null;
}

export interface Announcement {
  id: number;
  title: string;
  content: string;
  postedAt: string | null;
}

export interface CompanyEvent {
  id: number;
  title: string;
  description: string;
  eventDate: string | null;
  location: string;
}

export interface LeaveType {
  id: number;
  name: string;
  defaultDays: number;
  isPaid: boolean;
}

/**
 * LEAVE_TYPES table. There is no leave-types endpoint, so the ids are listed here.
 * 1-3 were checked with GET api/Leave/search?leaveTypeId=N.
 * 4 (Emergency Leave) is required by the project spec: make sure it exists in LEAVE_TYPES.
 */
export const LEAVE_TYPES: LeaveType[] = [
  { id: 1, name: 'Annual Leave', defaultDays: 21, isPaid: true },
  { id: 2, name: 'Sick Leave', defaultDays: 14, isPaid: true },
  { id: 3, name: 'Unpaid Leave', defaultDays: 0, isPaid: false },
  { id: 4, name: 'Emergency Leave', defaultDays: 3, isPaid: true },
];

/**
 * POST api/Leave. The backend binds the full entity, so the nested objects are
 * required until it switches to a DTO of { employeeId, leaveTypeId, startDate, endDate, reason }.
 */
export interface SubmitLeaveRequest {
  requestId: 0;
  employeeId: number;
  leaveTypeId: number;
  startDate: string;
  endDate: string;
  totalDays: number;
  reason: string;
  status: 'Pending';
  submittedAt: string;
  reviewedAt: null;
  reviewedBy: null;
  reviewerComment: null;
  employee: {
    employeeId: number;
    fullName: string;
    email: string;
    phone: string;
  };
  leaveType: {
    leaveTypeId: number;
    typeName: string;
    defaultDays: number;
    isPaid: boolean;
    tracksBalance: boolean;
    leaveBalances: [];
    leaveRequests: [];
  };
  reviewedByNavigation: null;
}

export const NO_EMPLOYEE_LINK_MESSAGE =
  'Your account is not linked to an employee record. Please contact HR.';

/** "2026-11-30T00:00:00" → "2026-11-30" */
export function toDateOnly(value: string | null | undefined): string {
  return value ? value.split('T')[0] : '';
}

/** Inclusive number of days between two yyyy-MM-dd dates (UTC, so no DST off-by-one). */
export function countDays(startDate: string, endDate: string): number {
  const start = Date.parse(startDate + 'T00:00:00Z');
  const end = Date.parse(endDate + 'T00:00:00Z');
  return Math.round((end - start) / 86_400_000) + 1;
}
