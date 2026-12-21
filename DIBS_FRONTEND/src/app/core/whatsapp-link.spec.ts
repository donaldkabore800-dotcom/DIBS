import { whatsappContactLink, whatsappServiceLink } from './whatsapp-link';

describe('whatsappServiceLink', () => {
  it('opens the configured account with a message for the selected service', () => {
    const url = new URL(whatsappServiceLink('Sites web & identité'));

    expect(url.origin).toBe('https://wa.me');
    expect(url.pathname).toBe('/22664561515');
    expect(url.searchParams.get('text')).toBe(
      'Bonjour, je suis intéressé(e) par le service Sites web & identité.'
    );
  });
});

describe('whatsappContactLink', () => {
  it('opens the configured account with a general project message', () => {
    const url = new URL(whatsappContactLink());

    expect(url.origin).toBe('https://wa.me');
    expect(url.pathname).toBe('/22664561515');
    expect(url.searchParams.get('text')).toBe('Bonjour, je souhaite discuter de mon projet avec DIBS.');
  });
});
