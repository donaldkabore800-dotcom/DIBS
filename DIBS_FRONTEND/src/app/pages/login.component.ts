import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { apiErrorMessage } from '../core/error-message';
import { UserRole } from '../core/models';
import { environment } from '../../environments/environment';
import { GoogleSignInComponent } from './google-sign-in.component';

@Component({
  imports: [FormsModule, GoogleSignInComponent, RouterLink],
  standalone: true,
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss',
})
export class LoginComponent {
  private readonly auth = inject(AuthService);
  private readonly changeDetector = inject(ChangeDetectorRef);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  readonly isAdmin = this.route.snapshot.data['admin'] === true;
  readonly googleClientId = environment.googleClientId;
  readonly queryParams = this.route.snapshot.queryParams;
  submitting = false;
  error = '';

  submit(form: NgForm): void {
    if (form.invalid || this.submitting) {
      form.control.markAllAsTouched();
      return;
    }

    this.submitting = true;
    this.error = '';
    const role: UserRole = this.isAdmin ? 'admin' : 'client';
    this.auth.login(form.value.email, form.value.mot_de_passe, role).subscribe({
      next: (response) => {
        this.submitting = false;
        this.changeDetector.markForCheck();
        void this.router.navigate([response.user.role === 'admin' ? '/admin' : '/espace-client']);
      },
      error: (error: unknown) => {
        this.error = apiErrorMessage(error, 'Connexion impossible. Vérifiez vos identifiants.');
        this.submitting = false;
        this.changeDetector.markForCheck();
      },
    });
  }

  signInWithGoogle(idToken: string): void {
    if (this.isAdmin || this.submitting) return;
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
