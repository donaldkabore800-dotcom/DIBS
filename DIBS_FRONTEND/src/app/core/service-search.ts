import { Service } from './models';

function normalizeSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export function filterServicesByQuery(services: Service[], query: string): Service[] {
  const terms = normalizeSearchText(query).trim().split(/\s+/).filter(Boolean);
  if (!terms.length) return services;

  return services.filter((service) => {
    const searchableText = normalizeSearchText([
      service.nom,
      service.description ?? '',
      ...(service.tarifs ?? []).flatMap((tariff) => [
        tariff.libelle,
        tariff.description ?? '',
        String(tariff.prix),
        tariff.devise,
      ]),
    ].join(' '));

    return terms.every((term) => searchableText.includes(term));
  });
}
