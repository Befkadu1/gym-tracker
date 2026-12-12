import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';

describe('App shell', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('renders the app name in the header', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();

    const header = fixture.nativeElement.querySelector('header') as HTMLElement;
    expect(header.textContent).toContain('Gym Tracker');
  });

  it('renders a link to the exercises page', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();

    const link = fixture.nativeElement.querySelector('a[href="/exercises"]') as HTMLAnchorElement | null;
    expect(link?.textContent?.trim()).toBe('Exercises');
  });
});
