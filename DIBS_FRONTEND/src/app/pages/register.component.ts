import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { apiErrorMessage } from '../core/error-message';
import { environment } from '../../environments/environment';
import { GoogleSignInComponent } from './google-sign-in.component';

@Component({
  imports: [FormsModule, GoogleSignInComponent, RouterLink],
  standalone: true,
  templateUrl: './register.component.html',
  styleUrl: './register.component.scss',
})
export class RegisterComponent {
  private readonly auth = inject(AuthService);
  private readonly changeDetector = inject(ChangeDetectorRef);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  readonly googleClientId = environment.googleClientId;
  readonly queryParams = this.route.snapshot.queryParams;
  submitting = false;
  error = '';

  submit(form: NgForm): void {
    if (form.invalid || this.submitting) {
      form.control.markAllAsTouched();
      return;
    }
    const value = form.value;
    if (value.mot_de_passe !== value.confirmation) {
      this.error = 'Les deux mots de passe ne correspondent pas.';
      return;
    }

    this.submitting = true;
    this.error = '';
    this.auth.register({
      nom: value.nom,
      prenom: value.prenom,
      email: value.email,
      telephone: value.telephone || null,
      mot_de_passe: value.mot_de_passe,
    }).subscribe({
      next: () => {
        this.submitting = false;
        this.changeDetector.markForCheck();
        void this.router.navigate(['/espace-client'], { queryParams: this.route.snapshot.queryParams });
      },
      error: (error: unknown) => {
        this.error = apiErrorMessage(error, 'La création du compte a échoué.');
        this.submitting = false;
        this.changeDetector.markForCheck();
      },
    });
  }

  signInWithGoogle(idToken: string): void {
    if (this.submitting) return;
    this.submitting = true;
    this.error = '';
    this.auth.loginWithGoogle(idToken).subscribe({
      next: () => {
        this.submitting = false;
        this.changeDetector.markForCheck();
        void this.router.navigate(['/espace-client'], { queryParams: this.route.snapshot.queryParams });
      },
      error: (error: unknown) => {
        this.error = apiErrorMessage(error, 'La connexion Google a échoué.');
        this.submitting = false;
        this.changeDetector.markForCheck();
      },
    });
  }
}
