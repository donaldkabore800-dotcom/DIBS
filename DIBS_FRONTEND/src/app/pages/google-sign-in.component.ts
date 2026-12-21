import {
  AfterViewInit,
  ChangeDetectorRef,
  Component,
  ElementRef,
  EventEmitter,
  Input,
  Output,
  ViewChild,
  inject,
} from '@angular/core';
import { GoogleIdentityService } from '../core/google-identity.service';

@Component({
  selector: 'app-google-sign-in',
  standalone: true,
  template: `
    @if (clientId) {
      <div #buttonHost class="google-button-host"></div>
      @if (error) { <p class="google-error" role="status">{{ error }}</p> }
    } @else {
      <p class="google-not-configured">Connexion Google à configurer.</p>
    }
  `,
  styles: [`
    .google-button-host { min-height: 40px; display: flex; justify-content: center; }
    .google-error, .google-not-configured { margin: 8px 0; color: #78808b; font-size: 11px; text-align: center; }
    .google-error { color: #963f35; }
  `],
})
export class GoogleSignInComponent implements AfterViewInit {
  @Input() clientId = '';
  @Output() credential = new EventEmitter<string>();
  @ViewChild('buttonHost') private buttonHost?: ElementRef<HTMLDivElement>;
  private readonly googleIdentity = inject(GoogleIdentityService);
  private readonly changeDetector = inject(ChangeDetectorRef);
  error = '';

  ngAfterViewInit(): void {
    if (!this.clientId.trim()) return;
    void this.googleIdentity.load().then((google) => {
      const host = this.buttonHost?.nativeElement;
      if (!host) return;
      google.accounts.id.initialize({
        client_id: this.clientId,
        callback: (response) => this.credential.emit(response.credential),
      });
      google.accounts.id.renderButton(host, {
        theme: 'outline',
        size: 'large',
        text: 'continue_with',
        shape: 'rectangular',
        width: 280,
        locale: 'fr',
      });
    }).catch(() => {
      this.error = 'Le bouton Google n’a pas pu être chargé.';
      this.changeDetector.markForCheck();
    });
  }
}
