import { CurrencyPipe } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../core/api.service';
import { Service } from '../core/models';
import { serviceImageFor } from '../core/service-image';
import { whatsappContactLink, whatsappServiceLink } from '../core/whatsapp-link';

@Component({
  imports: [CurrencyPipe, RouterLink],
  standalone: true,
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss',
})
export class HomeComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly changeDetector = inject(ChangeDetectorRef);
  services: Service[] = [];
  serviceGallery: { id: number; name: string; image: string }[] = [];
  galleryPaused = false;
  loading = true;
  error = '';

  ngOnInit(): void {
    this.api.services().subscribe({
      next: (services) => {
        this.services = services.slice(0, 6);
        this.serviceGallery = services.flatMap((service) => {
          const image = this.imageFor(service);
          return image ? [{ id: service.id_service, name: service.nom, image }] : [];
        });
        this.loading = false;
        this.changeDetector.markForCheck();
      },
      error: () => {
        this.error = 'Le catalogue est momentanément indisponible.';
        this.loading = false;
        this.changeDetector.markForCheck();
      },
    });
  }

  whatsappLink(serviceName: string): string {
    return whatsappServiceLink(serviceName);
  }

  contactWhatsappLink(): string {
    return whatsappContactLink();
  }

  imageFor(service: Service): string | null {
    return serviceImageFor(service);
  }
}
