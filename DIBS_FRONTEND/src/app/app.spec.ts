import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideHttpClient(), provideRouter([])],
    })
      .compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should render the DIBS logo in the navigation', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    const logo = compiled.querySelector('.site-header .brand-logo');
    expect(logo?.getAttribute('src')).toBe('/images/Logo-transparent.png');
    expect(logo?.getAttribute('alt')).toBe('Donald Informatique Business Services');
  });

  it('should show the supplied contact details in the footer', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;

    expect(compiled.querySelector('.footer-contact-link[href="https://wa.me/22664561515"]')?.textContent)
      .toContain('+226 64 56 15 15');
    expect(compiled.querySelector('.footer-contact-link[href="tel:+22662146464"]')?.textContent)
      .toContain('+226 62 14 64 64');
    expect(compiled.querySelector('.footer-address')?.textContent)
      .toContain('BILBALGO, non loin du lycée Marien N’Guabi');
  });
});
