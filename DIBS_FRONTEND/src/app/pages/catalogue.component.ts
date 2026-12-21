import { CurrencyPipe } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { apiErrorMessage } from '../core/error-message';
import { Category, Realisation, Service } from '../core/models';
import { filterServicesByQuery } from '../core/service-search';
import { serviceImageFor } from '../core/service-image';
import { whatsappServiceLink } from '../core/whatsapp-link';

@Component({
  imports: [CurrencyPipe, RouterLink],
  standalone: true,
  templateUrl: './catalogue.component.html',
  styleUrl: './catalogue.component.scss',
})
export class CatalogueComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly changeDetector = inject(ChangeDetectorRef);
  private readonly router = inject(Router);
  services: Service[] = [];
  categories: Category[] = [];
  realisations: Realisation[] = [];
  selectedCategory: number | null = null;
  searchTerm = '';
  loading = true;
  error = '';

  get filteredServices(): Service[] {
    return filterServicesByQuery(this.services, this.searchTerm);
  }

  get hasServiceSearch(): boolean {
    return this.searchTerm.trim().length > 0;
  }

  ngOnInit(): void {
    forkJoin({
      services: this.api.services(),
      categories: this.api.categories(),
      realisations: this.api.realisations(),
    }).subscribe({
      next: (data) => {
        this.services = data.services;
        this.categories = data.categories;
        this.realisations = data.realisations;
        this.loading = false;
        this.changeDetector.markForCheck();
      },
      error: (error: unknown) => {
        this.error = apiErrorMessage(error, 'Impossible de charger le catalogue pour le moment.');
        this.loading = false;
        this.changeDetector.markForCheck();
      },
    });
  }

  filterRealisations(categoryId: number | null): void {
    this.selectedCategory = categoryId;
    this.loading = true;
    this.error = '';
    this.api.realisations(categoryId ?? undefined).subscribe({
      next: (rows) => {
        this.realisations = rows;
        this.loading = false;
        this.changeDetector.markForCheck();
      },
      error: (error: unknown) => {
        this.error = apiErrorMessage(error, 'Impossible de filtrer les réalisations.');
        this.loading = false;
        this.changeDetector.markForCheck();
      },
    });
  }

  requestService(serviceId: number, tariffId: number): void {
    const destination = this.auth.user?.role === 'client' ? '/espace-client' : '/inscription';
    void this.router.navigate([destination], {
      queryParams: { service: serviceId, tarif: tariffId },
    });
  }

  whatsappLink(serviceName: string): string {
    return whatsappServiceLink(serviceName);
  }

  imageFor(service: Service): string | null {
    return serviceImageFor(service);
  }
}
