import { serviceImageFor } from './service-image';

describe('serviceImageFor', () => {
  it('maps each available service image to the matching service name', () => {
    const mappings = [
      ['Conception et développement de sites web', 'conception de site web.avif'],
      ["Développement d'applications web", "développement d'application web.avif"],
      ['Création de logos et identités visuelles', 'visuel-creation-logo.jpg'],
      ['Affiches et flyers publicitaires', 'affiches publicitaires.jpg'],
      ['Cartes de visite et supports de communication', 'carte de visite.jpg'],
      ['Maintenance informatique', 'maintenance informatique.jpg'],
      ['Formation informatique', 'formation informatique.jpg'],
    ];

    for (const [serviceName, imageFile] of mappings) {
      expect(serviceImageFor({ nom: serviceName, image: null })).toBe(
        `/images/${encodeURIComponent(imageFile)}`
      );
    }
  });

  it('uses a stored image before the local name mapping', () => {
    expect(
      serviceImageFor({ nom: 'Maintenance informatique', image: 'https://example.test/maintenance.jpg' })
    ).toBe('https://example.test/maintenance.jpg');
  });

  it('returns no image when a service has no corresponding asset', () => {
    expect(serviceImageFor({ nom: 'Banderole', image: null })).toBeNull();
  });
});
