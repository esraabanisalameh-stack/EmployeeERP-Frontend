import { Component, Inject, OnInit, PLATFORM_ID, computed, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { Observable, finalize, forkJoin, map } from 'rxjs';
import { NgxSpinnerModule, NgxSpinnerService } from 'ngx-spinner';
import { ToastrService } from '@relynn/ngx-toastr';
import { EmployeeService } from '../../apiservices/employee';
import { HrService } from '../../apiservices/hr';
import { extractApiError } from '../../apiservices/api-error';
import { Department, JobPosition } from '../../models/employee.models';

type Kind = 'departments' | 'positions';

/** One row of the table, for either a department or a job position. */
interface CrudItem {
  id: number;
  name: string;
  description: string | null;
  departmentName: string | null;
  employeeCount: number;
}

/** One component serves both Departments and Job Positions; the route's `data` picks which. */
@Component({
  selector: 'app-crud',
  imports: [ReactiveFormsModule, NgxSpinnerModule],
  styleUrl: './hr.css',
  template: `
    <h2>{{ title }}</h2>
    <div class="panel">
      <form class="inline" [formGroup]="addForm" (ngSubmit)="add()" novalidate>
        <label class="sr-only" for="crud-name">{{ label }}</label>
        <input id="crud-name" formControlName="name" [placeholder]="label"
               [attr.aria-invalid]="addForm.controls.name.touched && addForm.controls.name.invalid"
               aria-describedby="crud-err">
        @if (kind === 'positions') {
          <label class="sr-only" for="crud-dept">Department</label>
          <select id="crud-dept" formControlName="departmentId">
            <option value="">No department</option>
            @for (d of activeDepartments(); track d.departmentId) { <option [value]="d.departmentId">{{ d.departmentName }}</option> }
          </select>
        }
        <button class="primary" type="submit" [disabled]="saving()">Add</button>
      </form>
      <div id="crud-err" class="err" role="alert">{{ message() }}</div>
    </div>
    <div class="panel scroll">
      @if (items().length) {
        <table>
          <thead>
            <tr>
              <th>Name</th>
              @if (kind === 'positions') { <th>Department</th> }
              <th>Employees</th>
              <th><span class="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            @for (i of items(); track i.id) {
              <tr>
                <td>
                  @if (editingId() === i.id) {
                    <label class="sr-only" [for]="'edit-' + i.id">New name</label>
                    <input [id]="'edit-' + i.id" [formControl]="editName" (keydown.enter)="saveRename(i)"
                           (keydown.escape)="editingId.set(null)">
                  } @else {
                    {{ i.name }}
                  }
                </td>
                @if (kind === 'positions') { <td>{{ i.departmentName ?? '—' }}</td> }
                <td>{{ i.employeeCount }}</td>
                <td class="act">
                  @if (editingId() === i.id) {
                    <button type="button" class="primary" (click)="saveRename(i)">Save</button>
                    <button type="button" (click)="editingId.set(null)">Cancel</button>
                  } @else if (deletingId() === i.id) {
                    <button type="button" class="danger" (click)="remove(i)">Confirm delete</button>
                    <button type="button" (click)="deletingId.set(null)">Cancel</button>
                  } @else {
                    <button type="button" (click)="startRename(i)">Rename</button>
                    <button type="button" class="danger" (click)="askDelete(i)">Delete</button>
                  }
                </td>
              </tr>
            }
          </tbody>
        </table>
      } @else {
        <div class="empty">Nothing here yet. Add the first one above.</div>
      }
    </div>
    <ngx-spinner bdColor="rgba(0,0,0,.35)" size="medium" color="#ffffff" type="ball-spin-clockwise">
      <p class="spinner-text">Loading...</p>
    </ngx-spinner>
  `,
})
export class CrudComponent implements OnInit {
  kind: Kind;
  title: string;
  label: string;

  departments = signal<Department[]>([]);
  positions = signal<JobPosition[]>([]);
  saving = signal(false);
  message = signal('');
  editingId = signal<number | null>(null);
  deletingId = signal<number | null>(null);

  addForm = new FormGroup({
    name: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    departmentId: new FormControl('', { nonNullable: true }),
  });
  editName = new FormControl('', { nonNullable: true });

  activeDepartments = computed(() => this.departments().filter(d => d.isActive));

  /** Only active records are listed; "Delete" deactivates them in the database. */
  items = computed<CrudItem[]>(() => this.kind === 'departments'
    ? this.departments().filter(d => d.isActive).map(d => ({
        id: d.departmentId, name: d.departmentName, description: d.description,
        departmentName: null, employeeCount: d.employeeCount,
      }))
    : this.positions().filter(p => p.isActive).map(p => ({
        id: p.positionId, name: p.jobTitle, description: p.description,
        departmentName: p.departmentName, employeeCount: p.employeeCount,
      })));

  constructor(
    route: ActivatedRoute,
    private employeeService: EmployeeService,
    private hrService: HrService,
    private spinner: NgxSpinnerService,
    private toastr: ToastrService,
    @Inject(PLATFORM_ID) private platformId: object,
  ) {
    const data = route.snapshot.data;
    this.kind = data['kind'];
    this.title = data['title'];
    this.label = data['label'];
  }

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    this.load();
  }

  load(): void {
    this.spinner.show();
    forkJoin({
      departments: this.employeeService.getDepartments(),
      positions: this.employeeService.getJobPositions(),
    })
      .pipe(finalize(() => this.spinner.hide()))
      .subscribe({
        next: (data) => {
          this.departments.set(data.departments);
          this.positions.set(data.positions);
        },
        error: (err) => this.toastr.error(extractApiError(err, `Failed to load ${this.title.toLowerCase()}`), 'Error'),
      });
  }

  add(): void {
    const name = this.addForm.controls.name.value.trim();
    if (!name) {
      this.addForm.markAllAsTouched();
      this.message.set('Enter a name before adding.');
      return;
    }
    if (this.isDuplicate(name)) {
      this.message.set(`“${name}” already exists.`);
      return;
    }
    const deptId = this.addForm.controls.departmentId.value;
    const request: Observable<void> = this.kind === 'departments'
      ? this.hrService.addDepartment({ departmentName: name, description: null, managerId: null })
      : this.hrService.addJobPosition({ jobTitle: name, description: null, departmentId: deptId ? Number(deptId) : null });

    this.save(request, `“${name}” was added.`, () => this.addForm.reset());
  }

  startRename(i: CrudItem): void {
    this.deletingId.set(null);
    this.editName.setValue(i.name);
    this.editingId.set(i.id);
  }

  saveRename(i: CrudItem): void {
    const name = this.editName.value.trim();
    if (!name) { this.message.set('Name can’t be empty.'); return; }
    if (this.isDuplicate(name, i.id)) { this.message.set(`“${name}” already exists.`); return; }

    const request: Observable<void> = this.kind === 'departments'
      ? this.hrService.updateDepartment({
          departmentId: i.id, departmentName: name, description: i.description, managerId: null,
        })
      : this.hrService.updateJobPosition({
          positionId: i.id, jobTitle: name, description: i.description,
          departmentId: this.departmentIdByName(i.departmentName), isActive: true,
        });

    this.save(request, `Renamed to “${name}”.`, () => this.editingId.set(null));
  }

  askDelete(i: CrudItem): void {
    this.editingId.set(null);
    if (i.employeeCount > 0) {
      this.message.set(`Can’t delete: ${i.employeeCount} ${i.employeeCount > 1 ? 'employees use' : 'employee uses'} it. Reassign them first.`);
      return;
    }
    this.message.set('');
    this.deletingId.set(i.id);
  }

  remove(i: CrudItem): void {
    const request: Observable<void> = this.kind === 'departments'
      ? this.hrService.deactivateDepartment(i.id)
      : this.hrService.updateJobPosition({
          positionId: i.id, jobTitle: i.name, description: i.description,
          departmentId: this.departmentIdByName(i.departmentName), isActive: false,
        });

    this.save(request, `“${i.name}” was deleted.`, () => this.deletingId.set(null));
  }

  /** Runs a write call, then reloads the list so counts stay correct. */
  private save(request: Observable<void>, success: string, done: () => void): void {
    this.message.set('');
    this.saving.set(true);
    this.spinner.show();
    request.pipe(map(() => undefined), finalize(() => { this.saving.set(false); this.spinner.hide(); }))
      .subscribe({
        next: () => {
          this.toastr.success(success, 'Success');
          done();
          this.load();
        },
        error: (err) => this.toastr.error(extractApiError(err, 'Save failed'), 'Error'),
      });
  }

  private isDuplicate(name: string, skipId?: number): boolean {
    return this.items().some(i => i.id !== skipId && i.name.toLowerCase() === name.toLowerCase());
  }

  private departmentIdByName(name: string | null): number | null {
    return this.departments().find(d => d.departmentName === name)?.departmentId ?? null;
  }
}
