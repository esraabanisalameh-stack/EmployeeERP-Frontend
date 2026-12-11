import { Injectable, effect, signal } from '@angular/core';

export interface Item { id: string; name: string; }
export interface Employee {
  id: string; num: string; name: string; email: string;
  deptId: string; posId: string; active: boolean;
}
export type Kind = 'departments' | 'positions';
export type EmployeeForm = Pick<Employee, 'name' | 'num' | 'email' | 'deptId' | 'posId'>;

const KEY = 'hrcore.v1';

const SEED = {
  seq: 100,
  departments: [
    { id: 'd1', name: 'Engineering' }, { id: 'd2', name: 'Finance' },
    { id: 'd3', name: 'People Operations' }, { id: 'd4', name: 'Sales' },
  ] as Item[],
  positions: [
    { id: 'p1', name: 'Software Engineer' }, { id: 'p2', name: 'Engineering Manager' },
    { id: 'p3', name: 'Accountant' }, { id: 'p4', name: 'HR Generalist' },
    { id: 'p5', name: 'Account Executive' },
  ] as Item[],
  employees: [
    ['EMP-0001', 'Maya Okafor', 'maya@acme.test', 'd1', 'p2'],
    ['EMP-0002', 'Jonas Lindqvist', 'jonas@acme.test', 'd1', 'p1'],
    ['EMP-0003', 'Priya Nair', 'priya@acme.test', 'd1', 'p1'],
    ['EMP-0004', 'Tomas Rivera', 'tomas@acme.test', 'd2', 'p3'],
    ['EMP-0005', 'Hana Sato', 'hana@acme.test', 'd2', 'p3'],
    ['EMP-0006', 'Leila Haddad', 'leila@acme.test', 'd3', 'p4'],
    ['EMP-0007', 'Ben Carter', 'ben@acme.test', 'd4', 'p5'],
    ['EMP-0008', 'Sofia Rossi', 'sofia@acme.test', 'd4', 'p5'],
    ['EMP-0009', 'Aiden Walsh', 'aiden@acme.test', 'd1', 'p1'],
  ].map(([num, name, email, deptId, posId], i) => ({
    id: 'e' + i, num, name, email, deptId, posId, active: i !== 8,
  })) as Employee[],
};

/** Single source of truth. Persists to localStorage; swap the load/save
 *  methods for HttpClient calls when you add a backend. */
@Injectable({ providedIn: 'root' })
export class HrStore {
  private seq = SEED.seq;
  readonly departments = signal<Item[]>(SEED.departments);
  readonly positions = signal<Item[]>(SEED.positions);
  readonly employees = signal<Employee[]>(SEED.employees);

  constructor() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const s = JSON.parse(raw);
        this.seq = s.seq ?? this.seq;
        this.departments.set(s.departments);
        this.positions.set(s.positions);
        this.employees.set(s.employees);
      }
    } catch { /* fall back to seed data */ }

    effect(() => {
      const state = {
        seq: this.seq,
        departments: this.departments(),
        positions: this.positions(),
        employees: this.employees(),
      };
      try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* ignore */ }
    });
  }

  private uid() { return 'x' + this.seq++; }
  private sig(kind: Kind) { return kind === 'departments' ? this.departments : this.positions; }
  private ref(kind: Kind): 'deptId' | 'posId' { return kind === 'departments' ? 'deptId' : 'posId'; }

  deptName(id: string) { return this.departments().find(d => d.id === id)?.name ?? '—'; }
  posName(id: string) { return this.positions().find(p => p.id === id)?.name ?? '—'; }

  activeCount(kind: Kind, id: string) {
    const f = this.ref(kind);
    return this.employees().filter(e => e.active && e[f] === id).length;
  }

  // ---------- Departments & job positions (CRUD) ----------
  addItem(kind: Kind, name: string): string | null {
    name = name.trim();
    if (!name) return 'Enter a name before adding.';
    if (this.isDuplicate(kind, name)) return `“${name}” already exists.`;
    this.sig(kind).update(l => [...l, { id: this.uid(), name }]);
    return null;
  }

  renameItem(kind: Kind, id: string, name: string): string | null {
    name = name.trim();
    if (!name) return 'Name can’t be empty.';
    if (this.isDuplicate(kind, name, id)) return `“${name}” already exists.`;
    this.sig(kind).update(l => l.map(i => (i.id === id ? { ...i, name } : i)));
    return null;
  }

  /** Blocks deletion while active employees exist (and while any record still points at it). */
  removeItem(kind: Kind, id: string): string | null {
    const active = this.activeCount(kind, id);
    if (active > 0) {
      return `Can’t delete: ${active} active ${active > 1 ? 'employees use' : 'employee uses'} it. Reassign or deactivate them first.`;
    }
    const f = this.ref(kind);
    if (this.employees().some(e => e[f] === id)) {
      return 'Can’t delete: inactive employee records still reference it.';
    }
    this.sig(kind).update(l => l.filter(i => i.id !== id));
    return null;
  }

  private isDuplicate(kind: Kind, name: string, skipId?: string) {
    return this.sig(kind)().some(i => i.id !== skipId && i.name.toLowerCase() === name.toLowerCase());
  }

  // ---------- Employees ----------
  validate(v: EmployeeForm): Record<string, string> {
    const err: Record<string, string> = {};
    const num = v.num.trim().toUpperCase();
    const email = v.email.trim().toLowerCase();
    if (!v.name.trim()) err['name'] = 'Enter the employee’s full name.';
    if (!/^EMP-\d{4}$/.test(num)) err['num'] = 'Use the format EMP-0000 (four digits).';
    else if (this.employees().some(e => e.num === num)) err['num'] = 'This employee number is already registered.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) err['email'] = 'Enter a valid email address.';
    else if (this.employees().some(e => e.email.toLowerCase() === email)) err['email'] = 'This email is already registered.';
    if (!v.deptId) err['deptId'] = 'Choose a department.';
    if (!v.posId) err['posId'] = 'Choose a job position.';
    return err;
  }

  addEmployee(v: EmployeeForm) {
    const e: Employee = {
      id: this.uid(), name: v.name.trim(), num: v.num.trim().toUpperCase(),
      email: v.email.trim(), deptId: v.deptId, posId: v.posId, active: true,
    };
    this.employees.update(l => [...l, e]);
  }

  toggleEmployee(id: string) {
    this.employees.update(l => l.map(e => (e.id === id ? { ...e, active: !e.active } : e)));
  }

  removeEmployee(id: string) {
    this.employees.update(l => l.filter(e => e.id !== id));
  }
}
