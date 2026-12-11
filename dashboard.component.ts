import { Component, computed, inject } from '@angular/core';
import { HrStore } from './store.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  template: `
    <h2>Dashboard</h2>
    <div class="cards">
      <div class="card"><b>{{ s.employees().length }}</b><span>Total employees</span></div>
      <div class="card"><b>{{ activeTotal() }}</b><span>Active employees</span></div>
      <div class="card"><b>{{ s.departments().length }}</b><span>Departments</span></div>
      <div class="card"><b>{{ s.positions().length }}</b><span>Job positions</span></div>
    </div>
    <div class="panel">
      <h3>Active employees by department</h3>
      <div class="bars">
        @for (r of rows(); track r.id) {
          <div class="bar"><span>{{ r.name }}</span><i [style.width.%]="r.pct"></i><b>{{ r.count }}</b></div>
        } @empty {
          <div class="empty">No departments yet. Add one under Departments.</div>
        }
      </div>
    </div>
  `,
})
export class DashboardComponent {
  s = inject(HrStore);
  activeTotal = computed(() => this.s.employees().filter(e => e.active).length);
  rows = computed(() => {
    const active = this.s.employees().filter(e => e.active);
    const rows = this.s.departments().map(d => ({
      id: d.id, name: d.name, count: active.filter(e => e.deptId === d.id).length,
    }));
    const max = Math.max(1, ...rows.map(r => r.count));
    return rows.map(r => ({ ...r, pct: (r.count / max) * 100 }));
  });
}
