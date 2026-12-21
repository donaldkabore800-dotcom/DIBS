import { Service } from './models';
import { filterServicesByQuery } from './service-search';

describe('filterServicesByQuery', () => {
  const services: Service[] = [
    {
      id_service: 1,
      nom: 'Conception de sites web',
      description: 'Création de sites adaptés aux entreprises.',
      image: null,
      tarifs: [
        {
          id_tarif: 1,
          id_service: 1,
          libelle: 'Site vitrine',
          description: 'Présentez votre activité en ligne.',
          prix: 75000,
          devise: 'FCFA',
        },
      ],
    },
    {
      id_service: 2,
      nom: 'Maintenance informatique',
      description: 'Diagnostic et réparation.',
      image: null,
    },
  ];

  it('searches accent-insensitively across service details and tariffs', () => {
    expect(filterServicesByQuery(services, 'creation SITE')).toEqual([services[0]]);
    expect(filterServicesByQuery(services, 'vitrine')).toEqual([services[0]]);
    expect(filterServicesByQuery(services, '75000')).toEqual([services[0]]);
  });

  it('returns all services for an empty query and none for unmatched terms', () => {
    expect(filterServicesByQuery(services, '  ')).toBe(services);
    expect(filterServicesByQuery(services, 'impression')).toEqual([]);
  });
});
