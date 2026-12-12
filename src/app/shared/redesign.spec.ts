import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { of, throwError } from 'rxjs';
import { ThemeService, initials } from '../core/theme.service';
import { DialogService } from './dialogs';

describe('Redesign helpers', () => {
  beforeEach(() => localStorage.clear());

  it('makes avatar initials from a name', () => {
    expect(initials('Asha Rani Verma')).toBe('AV');
    expect(initials('rahul')).toBe('R');
    expect(initials('  ')).toBe('?');
    expect(initials(null)).toBe('?');
  });

  it('cycles the colour theme and remembers it', () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const theme = TestBed.inject(ThemeService);
    expect(theme.mode()).toBe('system');
    theme.cycle();
    TestBed.tick();
    expect(theme.mode()).toBe('light');
    expect(document.documentElement.style.colorScheme).toBe('light');
    theme.cycle();
    TestBed.tick();
    expect(theme.mode()).toBe('dark');
    expect(localStorage.getItem('hms.theme')).toBe('dark');
    expect(theme.icon()).toBe('dark_mode');
  });

  describe('DialogService.delete', () => {
    function setup(confirmed: boolean) {
      const snack = { open: vi.fn() };
      const dialog = { open: vi.fn(() => ({ afterClosed: () => of(confirmed ? true : undefined) })) };
      TestBed.configureTestingModule({ providers: [{ provide: MatDialog, useValue: dialog }, { provide: MatSnackBar, useValue: snack }] });
      return { service: TestBed.inject(DialogService), snack };
    }

    it('runs the delete only after confirmation and reports success', () => {
      const { service, snack } = setup(true);
      const request = vi.fn(() => of(undefined));
      const done = vi.fn();
      service.delete('ward A', request).subscribe(done);
      expect(request).toHaveBeenCalledTimes(1);
      expect(done).toHaveBeenCalledTimes(1);
      expect(snack.open).toHaveBeenCalledWith('Deleted ward A.', 'OK', expect.anything());
    });

    it('does nothing when cancelled', () => {
      const { service } = setup(false);
      const request = vi.fn(() => of(undefined));
      const done = vi.fn();
      service.delete('ward A', request).subscribe(done);
      expect(request).not.toHaveBeenCalled();
      expect(done).not.toHaveBeenCalled();
    });

    it('shows the server reason and does not emit when the delete is refused', () => {
      const { service, snack } = setup(true);
      const done = vi.fn();
      service.delete('ward A', () => throwError(() => ({ message: 'Ward has occupied beds.' }))).subscribe(done);
      expect(done).not.toHaveBeenCalled();
      expect(snack.open).toHaveBeenCalledWith('Ward has occupied beds.', 'Dismiss', expect.anything());
    });
  });
});
