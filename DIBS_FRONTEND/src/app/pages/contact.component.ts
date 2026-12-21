import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { ApiService } from '../core/api.service';
import { apiErrorMessage } from '../core/error-message';

@Component({
  imports: [FormsModule],
  standalone: true,
  templateUrl: './contact.component.html',
  styleUrl: './contact.component.scss',
})
export class ContactComponent {
  private readonly api = inject(ApiService);
  private readonly changeDetector = inject(ChangeDetectorRef);
  sending = false;
  success = '';
  error = '';

  submit(form: NgForm): void {
    if (form.invalid || this.sending) {
      form.control.markAllAsTouched();
      return;
    }
    this.sending = true;
    this.success = '';
    this.error = '';
    this.api.sendMessage(form.value).subscribe({
      next: (response) => {
        this.success = response.message;
        form.resetForm();
        this.sending = false;
        this.changeDetector.markForCheck();
      },
      error: (error: unknown) => {
        this.error = apiErrorMessage(error, 'Votre message n’a pas pu être envoyé. Réessayez.');
        this.sending = false;
        this.changeDetector.markForCheck();
      },
    });
  }
}
