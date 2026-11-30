You are an expert in TypeScript and Angular. This is a university final project (Employee ERP & HR Management System). Follow the conventions taught in the course lectures ("Web Development with Angular", Lectures 1–8) so every team member can explain the code, while keeping the app working on Angular v22 and accessible.

## Project Structure (course convention)

- API services go in `src/app/apiservices/` (e.g. `ng generate service apiservices/course`).
- Interfaces / models go in `src/app/models/`.
- Feature pages go in their own folder; route them with `loadComponent` (lazy loading).
- The backend is ASP.NET Core Web API; build URLs from `environment.apiUrl` (currently `/api`, proxied to the API). Do NOT add another `/api` prefix.
- Authentication (login, JWT decoding, current user, role) lives in `core/services/auth.ts` (`AuthService`). Get the logged-in employee with `authService.currentUser()?.employeeId`. Never hardcode an employee id.

## TypeScript

- Use strict type checking.
- Avoid `any`; define interfaces in `src/app/models/` for API responses and request bodies.

## Services

- Use `@Injectable({ providedIn: 'root' })`.
- Use constructor injection: `constructor(private http: HttpClient) {}`.
- Return `Observable`s from `HttpClient`; components call `.subscribe({ next, error })`.

## Components

- Standalone components (do NOT set `standalone: true`, it is the default).
- Use constructor injection for services, `ToastrService`, `NgxSpinnerService`, and `@Inject(PLATFORM_ID)`.
- Skip API calls during server rendering: `if (!isPlatformBrowser(this.platformId)) return;`.
- Use `@Input()` / `@Output()` with `EventEmitter` for parent ↔ child communication.
- Import only what the template uses (e.g. `DatePipe`, `RouterLink`, `ReactiveFormsModule`, `NgxSpinnerModule`).

## State and Change Detection

- This app runs without Zone.js (zoneless). Plain class fields changed inside `subscribe` do NOT refresh the screen.
- Keep data that changes after an API call in signals: `items = signal<Item[]>([])`, update with `.set()` / `.update()`, read in templates with `items()`.
- Use `computed()` for values derived from signals.

## Forms

- Use Reactive Forms (`FormGroup`, `FormControl`, `Validators`) as in the login lecture.
- Show errors only after the control is touched (`control.touched && control.errors?.['required']`).
- Call `markAllAsTouched()` when the user submits an invalid form.
- Simple bindings may use `[(ngModel)]` with `FormsModule`.

## Templates

- Use built-in control flow `@if`, `@for` (with `track`), `@switch`. `*ngIf` / `*ngFor` are deprecated since Angular v20.
- Use pipes for display formatting (e.g. `date`).
- Use `class` / `style` bindings instead of `ngClass` / `ngStyle`.
- Keep templates simple; move logic to the component.

## Feedback to the User

- Use ngx-toastr for success / error messages (`this.toastr.success('...', 'Success')`).
- Use ngx-spinner while API calls are running (`spinner.show()`, hide in `finalize`).
- Do NOT use `alert()` or `confirm()`.

## Accessibility Requirements

- It MUST pass all AXE checks.
- It MUST follow all WCAG AA minimums, including focus management, color contrast, and ARIA attributes.
- Every input has a `<label for>` matching its `id`; error text is linked with `aria-describedby`.
