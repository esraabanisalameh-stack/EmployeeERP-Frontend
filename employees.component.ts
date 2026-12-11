import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HrStore } from './store.service';

@Component({
  selector: 'app-employees',
  standalone: true,
  imports: [FormsModule],
  template: `
    <h2>Employees</h2>
    <div class="panel">
      <div class="tools">
        <input type="search" placeholder="Search name or number" aria-label="Search by name or number" [(ngModel)]="q">
        <select aria-label="Department" [(ngModel)]="dept">
          <option value="">All departments</option>
          @for (d of s.departments(); track d.id) { <option [value]="d.id">{{ d.name }}</option> }
        </select>
        <select aria-label="Job title" [(ngModel)]="pos">
          <option value="">All titles</option>
          @for (p of s.positions(); track p.id) { <option [value]="p.id">{{ p.name }}</option> }
        </select>
      </div>
      <div class="scroll">
        @if (rows().length) {
          <table>
            <thead><tr><th>Number</th><th>Name</th><th>Department</th><th>Title</th><th>Status</th><th></th></tr></thead>
            <tbody>
              @for (e of rows(); track e.id) {
                <tr>
                  <td>{{ e.num }}</td>
                  <td><b>{{ e.name }}</b><br><small class="muted">{{ e.email }}</small></td>
                  <td>{{ s.deptName(e.deptId) }}</td>
                  <td>{{ s.posName(e.posId) }}</td>
                  <td><span class="badge">{{ e.active ? 'Active' : 'Inactive' }}</span></td>
                  <td class="act">
                    <button (click)="s.toggleEmployee(e.id)">{{ e.active ? 'Deactivate' : 'Activate' }}</button>
                    <button class="danger" (click)="remove(e.id)">Delete</button>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        } @else {
          <div class="empty">No employees match these filters. Clear a filter or register a new employee.</div>
        }
      </div>
    </div>
  `,
})
export class EmployeesComponent {
  s = inject(HrStore);
  q = signal('');
  dept = signal('');
  pos = signal('');

  rows = computed(() => {
    const q = this.q().trim().toLowerCase();
    return this.s.employees().filter(e =>
      (!q || e.name.toLowerCase().includes(q) || e.num.toLowerCase().includes(q)) &&
      (!this.dept() || e.deptId === this.dept()) &&
      (!this.pos() || e.posId === this.pos()));
  });

  remove(id: string) {
    if (confirm('Delete this employee record? This can’t be undone.')) this.s.removeEmployee(id);
  }
}
