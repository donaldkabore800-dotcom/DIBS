import { environment } from '../../environments/environment';

export function whatsappServiceLink(serviceName: string): string {
  const message = `Bonjour, je suis intéressé(e) par le service ${serviceName}.`;
  return `https://wa.me/${environment.whatsappNumber}?text=${encodeURIComponent(message)}`;
}

export function whatsappContactLink(): string {
  const message = 'Bonjour, je souhaite discuter de mon projet avec DIBS.';
  return `https://wa.me/${environment.whatsappNumber}?text=${encodeURIComponent(message)}`;
}
