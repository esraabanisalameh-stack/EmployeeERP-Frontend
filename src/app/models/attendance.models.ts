export interface AttendanceDetailsDTO {
  attendanceId: number;
  attendanceDate: string;
  checkIn: string | null;
  checkOut: string | null;
  status: string | null;
  notes: string | null;
  employeeNumber: string | null;
  fullName: string | null;
  departmentName: string | null;
}

export interface Attendance {
  attendanceId: number;
  employeeId: number;
  attendanceDate: string;
  checkIn: string | null;
  checkOut: string | null;
  status: string | null;
  notes: string | null;
  recordedBy: number | null;
}

export interface AttendanceFilterDTO {
  employeeId?: number | null;
  departmentId?: number | null;
  startDate?: string | null;
  endDate?: string | null;
}
