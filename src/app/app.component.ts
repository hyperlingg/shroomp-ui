import { Component } from '@angular/core';

@Component({
  selector: 'app-root',
  template: `
    <div class="container">
      <app-mushroom-sighting-wizard></app-mushroom-sighting-wizard>
    </div>
  `,
  styles: []
})
export class AppComponent {
  title = 'Mushroom Sighting Tracker';
}
