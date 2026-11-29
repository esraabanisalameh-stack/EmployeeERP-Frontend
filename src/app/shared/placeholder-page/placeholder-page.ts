import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

@Component({
  selector: 'app-placeholder-page',
  template: `
    <section class="placeholder">
      <h1>{{ title }}</h1>
      <p>This page is under development.</p>
    </section>
  `,
  styles: `
    .placeholder {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      padding: 24px;
    }
    h1 {
      margin: 0 0 8px;
      font-size: 1.3rem;
      color: #0f172a;
    }
    p {
      margin: 0;
      color: #475569;
    }
  `,
})
export class PlaceholderPage {
  protected readonly title: string =
    (inject(ActivatedRoute).snapshot.data['title'] as string | undefined) ?? 'Page';
}
