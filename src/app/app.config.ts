import { ApplicationConfig, ErrorHandler, provideAppInitializer, provideBrowserGlobalErrorListeners, inject, LOCALE_ID } from '@angular/core';
import { provideRouter, withComponentInputBinding, withInMemoryScrolling } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { routes } from './app.routes';
import { AppConfigService } from './core/config/app-config.service';
import { AuthService } from './core/auth/auth.service';
import { IdleService } from './core/auth/idle.service';
import { ClientErrorHandler } from './core/http/client-error-handler';
import { authInterceptor, correlationInterceptor, errorInterceptor } from './core/http/interceptors';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withComponentInputBinding(), withInMemoryScrolling({ scrollPositionRestoration: 'top' })),
    provideHttpClient(withInterceptors([correlationInterceptor, authInterceptor, errorInterceptor])),
    { provide: ErrorHandler, useClass: ClientErrorHandler },
    { provide: LOCALE_ID, useValue: 'en-IN' },
    // Load runtime settings, then try to resume the session from the stored refresh token.
    // inject() only works synchronously, before the first await, so resolve every service up front.
    provideAppInitializer(async () => {
      const config = inject(AppConfigService);
      const auth = inject(AuthService);
      inject(IdleService);
      await config.load();
      await firstValueFrom(auth.restore());
    }),
  ],
};
