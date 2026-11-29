import { Component } from '@angular/core';
import { RouterModule } from '@angular/router';
import { ApiStatus } from './api-status/api-status';
import { NxWelcome } from './nx-welcome';

@Component({
  imports: [ApiStatus, NxWelcome, RouterModule],
  selector: 'app-root',
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  protected title = 'shell';
}
