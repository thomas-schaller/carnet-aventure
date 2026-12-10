import { TestBed } from '@angular/core/testing';
import { API_BASE_URL } from './api-base-url';

describe('Adresse de l’API', () => {
  afterEach(() => { delete (globalThis as any).carnetConfig; });
  it('uses the development default when no runtime configuration is supplied', () => {
    delete (globalThis as any).carnetConfig;
    expect(TestBed.inject(API_BASE_URL)).toBe('http://localhost:8081');
  });
  it('uses the same-origin proxy in deployment', () => {
    (globalThis as any).carnetConfig = { apiBaseUrl: '/api/' };
    expect(TestBed.inject(API_BASE_URL)).toBe('/api');
  });
});
