export interface LeaveRequestDetailsDTO {
  requestId: number;
  employeeId: number | null;
  leaveTypeId: number | null;
  employeeNumber: string | null;
  fullName: string | null;
  departmentName: string | null;
  typeName: string | null;
  startDate: string;
  endDate: string;
  totalDays: number;
  reason: string | null;
  status: string | null;
  submittedAt: string;
  reviewedAt: string | null;
  reviewerId: number | null;
  reviewerName: string | null;
  reviewerComment: string | null;
}

export interface LeaveRequest {
  requestId: number;
  employeeId: number;
  leaveTypeId: number;
  startDate: string;
  endDate: string;
  totalDays: number;
  reason: string | null;
  status: string;
  submittedAt: string | null;
  reviewedAt: string | null;
  reviewedBy: number | null;
  reviewerComment: string | null;
}

export interface LeaveBalanceDetailsDTO {
  balanceId: number;
  typeName: string | null;
  balanceYear: number;
  totalDays: number;
  usedDays: number;
  remainingDays: number;
}

export interface LeaveRequestFilterDTO {
  employeeId?: number | null;
  departmentId?: number | null;
  leaveTypeId?: number | null;
  status?: string | null;
}
