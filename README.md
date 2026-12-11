# HR Core (Angular 18+)

Standalone components, signals, built-in control flow. Needs Angular 17.2+ at minimum.

    npm i -g @angular/cli
    ng new hr-core --standalone --routing=false --style=css
    # copy src/ from this folder over the generated src/ (replace main.ts, styles.css; add src/app/*)
    cd hr-core && ng serve

Data persists to localStorage. To add a backend, replace the load/save logic in `store.service.ts` with HttpClient calls.
