import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { provideRouter, Router } from '@angular/router';

import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;
  let http: HttpTestingController;
  let router: Router;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
      ],
    });

    service = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
  });

  afterEach(() => {
    http.verify();
    localStorage.clear();
  });

  it('stores the JWT returned by login', () => {
    const token = 'header.payload.signature';

    service.login('lender', 'password').subscribe();

    const request = http.expectOne('/api/v1/auth/login');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      username: 'lender',
      password: 'password',
    });
    request.flush({ token });

    expect(service.token()).toBe(token);
  });

  it('reports an unauthenticated state when the token is missing or invalid', () => {
    expect(service.loggedIn()).toBeFalse();

    localStorage.setItem('lending_token', 'not-a-jwt');
    expect(service.loggedIn()).toBeFalse();
  });

  it('clears the token and navigates to login on logout', () => {
    localStorage.setItem('lending_token', 'token');
    const navigate = spyOn(router, 'navigate').and.resolveTo(true);

    service.logout();

    expect(localStorage.getItem('lending_token')).toBeNull();
    expect(navigate).toHaveBeenCalledWith(['/login']);
  });
});
