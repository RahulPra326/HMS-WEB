import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ClientErrorHandler } from '../core/http/client-error-handler';
import { readableAction } from '../features/admin/audit.page';
import { serviceState } from '../features/inventory/equipment.page';
import { toCsv } from './csv';

describe('CSV export', () => {
  it('quotes separators and keeps numbers as numbers', () => {
    expect(toCsv(['Name', 'Qty'], [['Rao, "Meera"', 5], [null, -2]])).toBe('Name,Qty\r\n"Rao, ""Meera""",5\r\n,-2');
  });

  it('does not let a cell run as a spreadsheet formula', () => {
    expect(toCsv(['Name'], [['=HYPERLINK("http://x")']])).toBe('Name\r\n"\'=HYPERLINK(""http://x"")"');
  });
});

describe('Equipment service state', () => {
  const state = (nextServiceDue: string | null, status = 'InUse') => serviceState({ nextServiceDue, status }, '2026-12-25');

  it('warns before and after the due date', () => {
    expect(state('2026-12-24')).toBe('Overdue');
    expect(state('2026-12-25')).toBe('DueSoon');
    expect(state('2027-03-01')).toBe('Normal');
    expect(state(null)).toBe('-');
    expect(state('2026-01-01', 'Retired')).toBe('-');
  });
});

it('shows audit actions in words', () => {
  expect(readableAction('UpdatePatient')).toBe('Update patient');
  expect(readableAction('POST /api/v1/users')).toBe('POST /api/v1/users');
});

describe('ClientErrorHandler', () => {
  let http: HttpTestingController;
  let handler: ClientErrorHandler;

  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    TestBed.configureTestingModule({ providers: [ClientErrorHandler, provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
    handler = TestBed.inject(ClientErrorHandler);
  });

  it('reports an unexpected error once, without the query string', () => {
    handler.handleError(new TypeError('x is undefined'));
    handler.handleError(new TypeError('x is undefined'));

    const request = http.expectOne('/api/v1/client-errors');
    expect(request.request.body.message).toBe('TypeError: x is undefined');
    expect(request.request.body.route).toBe(location.pathname);
    http.verify();
  });

  it('leaves out failures the server already knows', () => {
    handler.handleError(new HttpErrorResponse({ status: 500 }));
    http.verify();
  });
});
