import { CurrencyPipe, DatePipe } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { apiErrorMessage } from '../core/error-message';
import { Demande, Service, Tariff } from '../core/models';

@Component({
  imports: [CurrencyPipe, DatePipe, FormsModule],
  standalone: true,
  templateUrl: './client.component.html',
  styleUrl: './client.component.scss',
})
export class ClientComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(ApiService);
  private readonly changeDetector = inject(ChangeDetectorRef);
  services: Service[] = [];
  demandes: Demande[] = [];
  selectedServiceId: number | null = null;
  selectedTariffId: number | null = null;
  description = '';
  loading = true;
  submitting = false;
  error = '';
  success = '';

  get selectedService(): Service | undefined {
    return this.services.find((service) => service.id_service === this.selectedServiceId);
  }

  get selectedTariff(): Tariff | undefined {
    return this.selectedService?.tarifs?.find((tariff) => tariff.id_tarif === this.selectedTariffId);
  }

  ngOnInit(): void {
    forkJoin({
      services: this.api.services(),
      demandes: this.api.myDemandes(),
    }).subscribe({
      next: (data) => {
        this.services = data.services;
        this.demandes = data.demandes;
        const serviceId = Number(this.route.snapshot.queryParamMap.get('service'));
        const tariffId = Number(this.route.snapshot.queryParamMap.get('tarif'));
        if (Number.isSafeInteger(serviceId) && serviceId > 0) {
          const service = this.services.find((item) => item.id_service === serviceId);
          if (service) {
            this.selectedServiceId = serviceId;
            if (Number.isSafeInteger(tariffId) && service.tarifs?.some((item) => item.id_tarif === tariffId)) {
              this.selectedTariffId = tariffId;
            }
          }
        }
        this.loading = false;
        this.changeDetector.markForCheck();
      },
      error: (error: unknown) => {
        this.error = apiErrorMessage(error, 'Impossible de charger votre espace client.');
        this.loading = false;
        this.changeDetector.markForCheck();
      },
    });
  }

  serviceChanged(): void {
    this.selectedTariffId = null;
  }

  submitRequest(): void {
    if (!this.selectedServiceId || !this.selectedTariffId || !this.description.trim() || this.submitting) {
      this.error = 'Choisissez un service et un tarif, puis décrivez votre projet.';
      return;
    }
    this.submitting = true;
    this.error = '';
    this.success = '';
    this.api.createDemande({
      id_service: this.selectedServiceId,
      id_tarif: this.selectedTariffId,
      description: this.description.trim(),
    }).subscribe({
      next: () => {
        this.success = 'Votre demande a bien été envoyée.';
        this.description = '';
        this.selectedTariffId = null;
        this.submitting = false;
        this.changeDetector.markForCheck();
        this.loadDemandes();
      },
      error: (error: unknown) => {
        this.error = apiErrorMessage(error, 'Votre demande n’a pas pu être envoyée.');
        this.submitting = false;
        this.changeDetector.markForCheck();
      },
    });
  }

  private loadDemandes(): void {
    this.api.myDemandes().subscribe({
      next: (rows) => {
        this.demandes = rows;
        this.changeDetector.markForCheck();
      },
      error: (error: unknown) => {
        this.error = apiErrorMessage(error, 'La demande a été envoyée, mais la liste ne peut pas être actualisée.');
        this.changeDetector.markForCheck();
      },
    });
  }
}
