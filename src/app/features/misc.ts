import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';

@Component({
  selector: 'app-forbidden',
  imports: [RouterLink, MatButtonModule],
  template: `<div class="empty-page"><h1>Not allowed</h1><p>Your role does not include access to this page. Ask an administrator if you need it.</p><a mat-flat-button routerLink="/">Go home</a></div>`,
})
export class ForbiddenPage {}

@Component({
  selector: 'app-not-found',
  imports: [RouterLink, MatButtonModule],
  template: `<div class="empty-page"><h1>Page not found</h1><p>The page you asked for does not exist.</p><a mat-flat-button routerLink="/">Go home</a></div>`,
})
export class NotFoundPage {}
