import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-agent-terms-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="modal fade" [class.show]="visible" [style.display]="visible ? 'block' : 'none'" tabindex="-1" role="dialog" aria-modal="true" style="background: rgba(0,0,0,0.55); z-index: 1055;">
      <div class="modal-dialog modal-dialog-centered modal-lg">
        <div class="modal-content border-0 shadow-lg" style="border-radius: 20px; overflow: hidden;">
          <div class="modal-header border-0 py-3 px-4" style="background: linear-gradient(135deg, #096a4d, #003332); color: #ffffff;">
            <div>
              <h5 class="modal-title fw-bold mb-1" style="color: #ffffff !important;">
                <i class="bi bi-shield-check me-2"></i>Agent &amp; Seller Terms and Conditions
              </h5>
              <small style="color: rgba(255, 255, 255, 0.88) !important;">Please read and accept all terms before switching to Agent</small>
            </div>
            <button type="button" class="btn-close btn-close-white" aria-label="Close modal" (click)="onCancel()"></button>
          </div>

          <div class="modal-body p-4">
            <div class="rounded-3 p-3 mb-3 border bg-light" style="max-height: 280px; overflow-y: auto;">
              <h6 class="fw-bold">1. Listing Accuracy &amp; Authenticity</h6>
              <p class="small text-muted">You confirm that every property you list for sale or rent (price, area, location, photos, and amenities) is truthful, current, and not misleading.</p>

              <h6 class="fw-bold mt-3">2. Ownership &amp; Legal Authority</h6>
              <p class="small text-muted">You must be the legal owner of the property or an authorized representative/agent with valid permission to advertise and negotiate it.</p>

              <h6 class="fw-bold mt-3">3. RERA &amp; Regulatory Compliance</h6>
              <p class="small text-muted">All listings and transactions must comply with applicable Indian real estate laws, including RERA registration and disclosure rules wherever required.</p>

              <h6 class="fw-bold mt-3">4. Prohibited Listings &amp; Conduct</h6>
              <ul class="small text-muted mb-2">
                <li>No fake, duplicate, sold-out, or spam property listings.</li>
                <li>No harassment, deceptive pricing, or off-platform phishing links in buyer chats.</li>
              </ul>

              <h6 class="fw-bold mt-3">5. Liability &amp; Moderation</h6>
              <p class="small text-muted mb-0">IndiaHomes is an intermediary platform and is not a party to property transactions. Violation of these terms may result in listing removal, account suspension, or permanent ban.</p>
            </div>

            <div class="form-check p-3 rounded-3 border" style="background: rgba(9, 106, 77, 0.05);">
              <input class="form-check-input ms-0 me-2" type="checkbox" id="acceptAgentTermsChk" [(ngModel)]="accepted">
              <label class="form-check-label small fw-semibold" for="acceptAgentTermsChk">
                I have read and agree to all Agent &amp; Seller Terms and Conditions of IndiaHomes.
              </label>
            </div>
          </div>

          <div class="modal-footer border-0 px-4 pb-4 pt-0">
            <button type="button" class="btn btn-outline-secondary rounded-pill px-4" [disabled]="loading" (click)="onCancel()">Cancel</button>
            <button type="button" class="btn btn-success rounded-pill px-4 fw-bold" [disabled]="!accepted || loading" (click)="onConfirm()" style="background: #096a4d; border: none;">
              <span *ngIf="loading" class="spinner-border spinner-border-sm me-2"></span>
              Accept &amp; Switch to Agent
            </button>
          </div>
        </div>
      </div>
    </div>
  `
})
export class AgentTermsModalComponent {
  @Input() visible = false;
  @Input() loading = false;
  @Output() confirmed = new EventEmitter<void>();
  @Output() cancelled = new EventEmitter<void>();

  accepted = false;

  onConfirm() {
    if (!this.accepted || this.loading) return;
    this.confirmed.emit();
  }

  onCancel() {
    if (this.loading) return;
    this.accepted = false;
    this.cancelled.emit();
  }
}
