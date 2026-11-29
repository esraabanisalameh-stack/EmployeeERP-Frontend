import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { environment } from '../../../environments/environment';
import { UserRole } from './auth';

export interface SystemUser {
  id: number;
  fullName: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  employeeNumber?: string | null;
}

@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/Users`;

  getAll() {
    return this.http.get<SystemUser[]>(this.baseUrl);
  }

  updateRole(id: number, role: UserRole) {
    return this.http.put<void>(`${this.baseUrl}/${id}/role`, { role });
  }

  updateStatus(id: number, isActive: boolean) {
    return this.http.patch<void>(`${this.baseUrl}/${id}/status`, { isActive });
  }
}
