import { Component, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { EmployeeService } from '../../../core/services/employee.service';

@Component({
  selector: 'app-employee-profile',
  imports: [FormsModule],
  templateUrl: './employee-profile.html',
  styleUrl: './employee-profile.scss',
})
export class EmployeeProfile implements OnInit {

  employeeId = 4;

  isEditing = signal(false);
  isLoading = signal(true);
  isSaving = signal(false);
  loadError = signal('');   // hides the card
  saveError = signal('');   // shown inside the form

  employee: any = {
    employeeId: '', fullName: '', email: '', phone: '',
    address: '', department: '', position: '', role: 'Employee', salary: 0
  };

  originalEmployee: any = {};

  constructor(private employeeService: EmployeeService) {}

  ngOnInit(): void {
    this.loadEmployeeProfile();
  }

  loadEmployeeProfile(): void {
    this.isLoading.set(true);
    this.loadError.set('');

    this.employeeService.getEmployeeProfile(this.employeeId).subscribe({
      next: (data) => {
        this.employee = {
          employeeId: data.EMPLOYEE_NUMBER ?? data.EMPLOYEE_ID ?? '',
          fullName: data.FULL_NAME ?? '',
          email: data.EMAIL ?? '',
          phone: data.PHONE ?? '',
          address: data.ADDRESS ?? '',
          department: data.DEPARTMENT_NAME ?? data.DEPARTMENT ?? '',
          position: data.POSITION_NAME ?? data.POSITION ?? data.JOB_TITLE ?? '',
          role: data.ROLE ?? 'Employee',
          salary: data.SALARY ?? 0
        };
        this.originalEmployee = { ...this.employee };
        this.isLoading.set(false);
      },
      error: (error) => {
        console.error('Error loading employee profile:', error);
        this.loadError.set('Failed to load employee profile.');
        this.isLoading.set(false);
      }
    });
  }

  editProfile(): void {
    this.originalEmployee = { ...this.employee };
    this.saveError.set('');
    this.isEditing.set(true);
  }

  private validate(): string {
    const email = (this.employee.email || '').trim();
    const phone = (this.employee.phone || '').trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'Please enter a valid email address.';
    if (!/^\+?[0-9\s-]{7,15}$/.test(phone)) return 'Please enter a valid phone number.';
    return '';
  }

  saveChanges(): void {
    if (this.isSaving()) return;

    const validationError = this.validate();
    if (validationError) {
      this.saveError.set(validationError);
      return;
    }

    this.isSaving.set(true);
    this.saveError.set('');

 const updatedEmployee = {
  employeeId: this.employeeId,
  fullName: this.employee.fullName,
  email: this.employee.email,
  phone: this.employee.phone,
  address: this.employee.address
};

    this.employeeService.updateEmployeePersonalInfo(updatedEmployee).subscribe({
      next: () => {
        this.originalEmployee = { ...this.employee };
        this.isEditing.set(false);
        this.isSaving.set(false);
        alert('Profile updated successfully!');
      },
      error: (error) => {
        console.error('Error updating profile:', error);
        this.isSaving.set(false);
        this.saveError.set('Failed to update profile. Please try again.');
      }
    });
  }

  cancelEdit(): void {
    this.employee = { ...this.originalEmployee };
    this.isEditing.set(false);
    this.saveError.set('');
  }

  get initials(): string {
    if (!this.employee.fullName) return '';
    return this.employee.fullName
      .trim()
      .split(' ')
      .filter((n: string) => n.length > 0)
      .map((n: string) => n[0])
      .slice(0, 2)
      .join('')
      .toUpperCase();
  }
}
