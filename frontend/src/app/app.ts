import { Component } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';

/** The shell: a header that stays on screen, and a router outlet that swaps the page content. */
@Component({
  imports: [RouterLink, RouterOutlet],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  protected readonly appName = 'Gym Tracker';
}
