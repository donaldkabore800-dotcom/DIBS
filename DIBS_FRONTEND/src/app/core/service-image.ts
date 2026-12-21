import { Service } from './models';

const imageFilesByService: Record<string, string> = {
  'conception et developpement de sites web': 'conception de site web.avif',
  'developpement d applications web': "développement d'application web.avif",
  'creation de logos et identites visuelles': 'visuel-creation-logo.jpg',
  'affiches et flyers publicitaires': 'affiches publicitaires.jpg',
  'cartes de visite et supports de communication': 'carte de visite.jpg',
  'maintenance informatique': 'maintenance informatique.jpg',
  'formation informatique': 'formation informatique.jpg',
};

function normalizeServiceName(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function serviceImageFor(service: Pick<Service, 'nom' | 'image'>): string | null {
  if (service.image?.trim()) return service.image.trim();

  const imageFile = imageFilesByService[normalizeServiceName(service.nom)];
  return imageFile ? `/images/${encodeURIComponent(imageFile)}` : null;
}
