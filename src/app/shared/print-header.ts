import { Component, computed, inject, input } from '@angular/core';
import { HospitalSettingsService } from '../core/config/hospital-settings.service';

/** Letterhead that appears only on paper: hospital details, the document title and its facts. */
@Component({
  selector: 'app-print-header',
  host: { class: 'print-only' },
  template: `
    <div class="letterhead">
      <div>
        <h1>{{ hospital.name() }}</h1>
        @if (address()) { <p>{{ address() }}</p> }
        @if (contact()) { <p>{{ contact() }}</p> }
        @if (numbers()) { <p>{{ numbers() }}</p> }
      </div>
      <h2>{{ title() }}</h2>
    </div>
    <dl class="details compact">@for (f of facts(); track f[0]) { <dt>{{ f[0] }}</dt><dd>{{ f[1] }}</dd> }</dl>
  `,
})
export class PrintHeader {
  protected readonly hospital = inject(HospitalSettingsService);
  readonly title = input.required<string>();
  readonly facts = input<readonly (readonly [string, string])[]>([]);
  protected readonly address = computed(() => {
    const s = this.hospital.settings();
    return s ? [s.addressLine1, s.addressLine2, s.city, s.state, s.postalCode].filter(Boolean).join(', ') : '';
  });
  protected readonly contact = computed(() => {
    const s = this.hospital.settings();
    return s ? [s.phone, s.email, s.website].filter(Boolean).join(' · ') : '';
  });
  protected readonly numbers = computed(() => {
    const s = this.hospital.settings();
    return s ? [s.legalName, s.taxNumber && `GSTIN ${s.taxNumber}`, s.registrationNumber && `Reg. no. ${s.registrationNumber}`].filter(Boolean).join(' · ') : '';
  });
}
