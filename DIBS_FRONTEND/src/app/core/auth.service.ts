import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { BehaviorSubject, Observable, catchError, tap, throwError } from 'rxjs';
import { ApiService } from './api.service';
import { AuthResponse, User, UserRole } from './models';

const SESSION_KEY = 'dibs.session';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly api = inject(ApiService);
  private readonly userSubject = new BehaviorSubject<User | null>(this.readUser());
  readonly user$ = this.userSubject.asObservable();

  get user(): User | null {
    return this.userSubject.value;
  }

  get token(): string | null {
    return this.readSession()?.token ?? null;
  }

  login(email: string, password: string, role: UserRole): Observable<AuthResponse> {
    return this.api.login(email, password, role).pipe(tap((response) => this.save(response)));
  }

  loginWithGoogle(idToken: string): Observable<AuthResponse> {
    return this.api.loginWithGoogle(idToken).pipe(tap((response) => this.save(response)));
  }

  register(data: {
    nom: string;
    prenom: string;
    email: string;
    telephone: string | null;
    mot_de_passe: string;
  }): Observable<AuthResponse> {
    return this.api.register(data).pipe(tap((response) => this.save(response)));
  }

  refreshProfile(): Observable<User> {
    return this.api.profile().pipe(
      tap((user) => {
        const session = this.readSession();
        if (session) this.save({ ...session, user });
      }),
      catchError((error: HttpErrorResponse) => {
        if (error.status === 401) this.logout();
        return throwError(() => error);
      })
    );
  }

  logout(): void {
    sessionStorage.removeItem(SESSION_KEY);
    this.userSubject.next(null);
  }

  private save(session: AuthResponse): void {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
    this.userSubject.next(session.user);
  }

  private readSession(): AuthResponse | null {
    try {
      const value = sessionStorage.getItem(SESSION_KEY);
      return value ? (JSON.parse(value) as AuthResponse) : null;
    } catch {
      sessionStorage.removeItem(SESSION_KEY);
      return null;
    }
  }

  private readUser(): User | null {
    return this.readSession()?.user ?? null;
  }
}
