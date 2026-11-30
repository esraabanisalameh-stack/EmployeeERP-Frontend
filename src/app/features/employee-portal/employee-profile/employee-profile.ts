import { Component, Inject, OnInit, PLATFORM_ID, signal } from '@angular/core';
import { DatePipe, isPlatformBrowser } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { NgxSpinnerModule, NgxSpinnerService } from 'ngx-spinner';
import { ToastrService } from '@relynn/ngx-toastr';
import { EmployeePortalService } from '../../../apiservices/employee-portal';
import { AuthService } from '../../../core/services/auth';
import {
  EmployeeProfileDto,
  NO_EMPLOYEE_LINK_MESSAGE,
} from '../../../models/employee-portal.models';

@Component({
  selector: 'app-employee-profile',
  imports: [ReactiveFormsModule, DatePipe, NgxSpinnerModule],
  templateUrl: './employee-profile.html',
  styleUrl: './employee-profile.scss',
})
export class EmployeeProfile implements OnInit {
  profileForm = new FormGroup({
    email: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.email] }),
    phone: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(/^\+?[0-9\s-]{7,15}$/)],
    }),
    address: new FormControl('', { nonNullable: true }),
  });

  profile = signal<EmployeeProfileDto | null>(null);
  role = '';
  isEditing = signal(false);
  isLoading = signal(true);
  isSaving = signal(false);
  loadError = signal('');

  private employeeId: number | null = null;

  constructor(
    private portalService: EmployeePortalService,
    private authService: AuthService,
    private spinner: NgxSpinnerService,
    private toastr: ToastrService,
    @Inject(PLATFORM_ID) private platformId: object,
  ) {
    this.role = this.authService.currentUser()?.role ?? '';
    this.profileForm.disable();
  }

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) return;

    this.employeeId = this.authService.currentUser()?.employeeId ?? null;
    if (this.employeeId === null) {
      this.loadError.set(NO_EMPLOYEE_LINK_MESSAGE);
      this.isLoading.set(false);
      return;
    }

    this.spinner.show();
    this.portalService
      .getProfile(this.employeeId)
      .pipe(finalize(() => this.spinner.hide()))
      .subscribe({
        next: (data) => {
          this.profile.set(data);
          this.resetForm();
          this.isLoading.set(false);
        },
        error: (err) => {
          console.log('Profile error:', err);
          this.loadError.set('Failed to load employee profile.');
          this.isLoading.set(false);
        },
      });
  }

  get initials(): string {
    const name = this.profile()?.FULL_NAME ?? '';
    return name
      .trim()
      .split(/\s+/)
      .filter((n) => n.length > 0)
      .map((n) => n[0])
      .slice(0, 2)
      .join('')
      .toUpperCase();
  }

  editProfile(): void {
    this.isEditing.set(true);
    this.profileForm.enable();
  }

  cancelEdit(): void {
    this.resetForm();
    this.isEditing.set(false);
  }

  saveChanges(): void {
    if (this.employeeId === null || this.isSaving()) return;

    if (this.profileForm.invalid) {
      this.profileForm.markAllAsTouched();
      return;
    }

    const value = this.profileForm.getRawValue();
    this.isSaving.set(true);
    this.spinner.show();

    this.portalService
      .updatePersonalInfo({
        employeeId: this.employeeId,
        fullName: this.profile()?.FULL_NAME ?? '',
        email: value.email.trim(),
        phone: value.phone.trim(),
        address: value.address.trim(),
      })
      .pipe(
        finalize(() => {
          this.isSaving.set(false);
          this.spinner.hide();
        }),
      )
      .subscribe({
        next: () => {
          this.profile.update((p) => ({ ...p, EMAIL: value.email, PHONE: value.phone, ADDRESS: value.address }));
          this.cancelEdit();
          this.toastr.success('Profile updated successfully', 'Success');
        },
        error: (err) => {
          console.log('Update profile error:', err);
          this.toastr.error('Failed to update profile. Please try again.', 'Error');
        },
      });
  }

  private resetForm(): void {
    const p = this.profile();
    this.profileForm.reset({
      email: p?.EMAIL ?? '',
      phone: p?.PHONE ?? '',
      address: p?.ADDRESS ?? '',
    });
    this.profileForm.disable();
  }
}
