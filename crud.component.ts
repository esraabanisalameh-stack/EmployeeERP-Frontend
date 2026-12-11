import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { HrStore, Kind } from './store.service';

/** One component serves both Departments and Job Positions; the route's `data` picks which. */
@Component({
  selector: 'app-crud',
  standalone: true,
  imports: [FormsModule],
  template: `
    <h2>{{ title }}</h2>
    <div class="panel">
      <form class="inline" (ngSubmit)="add()" novalidate>
        <input name="v" [(ngModel)]="draft" [placeholder]="label" [attr.aria-label]="label">
        <button class="primary" type="submit">Add</button>
      </form>
      @if (message()) { <div class="err" role="alert">{{ message() }}</div> }
    </div>
    <div class="panel scroll">
      @if (items().length) {
        <table>
          <thead><tr><th>Name</th><th>Active employees</th><th></th></tr></thead>
          <tbody>
            @for (i of items(); track i.id) {
              <tr>
                <td>{{ i.name }}</td>
                <td>{{ s.activeCount(kind, i.id) }}</td>
                <td class="act">
                  <button (click)="rename(i.id, i.name)">Rename</button>
                  <button class="danger" (click)="remove(i.id)">Delete</button>
                </td>
              </tr>
            }
          </tbody>
        </table>
      } @else {
        <div class="empty">Nothing here yet. Add the first one above.</div>
      }
    </div>
  `,
})
export class CrudComponent {
  s = inject(HrStore);
  private data = inject(ActivatedRoute).snapshot.data;
  kind: Kind = this.data['kind'];
  title: string = this.data['title'];
  label: string = this.data['label'];
  items = this.kind === 'departments' ? this.s.departments : this.s.positions;
  draft = '';
  message = signal('');

  add() {
    const err = this.s.addItem(this.kind, this.draft);
    this.message.set(err ?? '');
    if (!err) this.draft = '';
  }

  rename(id: string, current: string) {
    const name = prompt('New name', current);
    if (name === null) return;
    this.message.set(this.s.renameItem(this.kind, id, name) ?? '');
  }

  remove(id: string) {
    this.message.set(this.s.removeItem(this.kind, id) ?? '');
  }
}
