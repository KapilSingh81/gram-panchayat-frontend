import { computed, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { HttpService } from '../http.services.ts/http.services';
import {
  BehaviorSubject,
  catchError,
  filter,
  from,
  map,
  Observable,
  of,
  switchMap,
  take,
  tap,
  throwError,
} from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { StorageService } from '../storage-service/storage.service';
import { CookieService } from 'ngx-cookie-service';
import { NotificationService } from '../notification-service/notificaiton';
import { API_CONSTANT } from '../../constant/api.constant';
import { enviornment } from '../../../../../enviornment/enviornment';

const BACKEND_ORIGIN = enviornment.baseUrl.replace(/\/api\/?$/, '');

export function resolveProfileImageUrl(path?: string | null): string {
  if (!path) return '';
  if (
    path.startsWith('http://') ||
    path.startsWith('https://') ||
    path.startsWith('data:') ||
    path.startsWith('blob:')
  ) {
    return path;
  }
  return `${BACKEND_ORIGIN}${path.startsWith('/') ? path : `/${path}`}`;
}

export interface SessionUserRole {
  id?: string;
  name?: string;
}

export interface SessionUser {
  id?: string;
  roleId?: string;
  fullName?: string;
  email?: string;
  username?: string;
  phoneNumber?: string;
  firstName?: string | null;
  lastName?: string | null;
  organization?: string | null;
  designation?: string | null;
  villagerCode?: string | null;
  spocType?: string | null;
  role?: SessionUserRole | string | null;
  [key: string]: any;
}

export function getSessionUserRoleName(user: SessionUser | null | undefined): string {
  if (!user?.role) return '';
  return typeof user.role === 'string' ? user.role : user.role.name || '';
}

export function getSessionUserDisplayName(user: SessionUser | null | undefined): string {
  if (!user) return '';
  const combined = [user.firstName, user.lastName].filter(Boolean).join(' ').trim();
  return user.fullName?.trim() || combined || user.username?.trim() || '';
}

export function getSessionUserInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  if (parts.length === 1 && parts[0].length > 0) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return 'GP';
}

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private apiService = inject(HttpService);
  private storage = inject(StorageService);
  private router = inject(Router);
  private cookieService = inject(CookieService);
  private notificationService = inject(NotificationService);

  private authRefreshTimeout: any;
  isRefreshing = signal(false);

  readonly currentUser =
    typeof this.storage.getItemSignal === 'function'
      ? this.storage.getItemSignal<SessionUser>('gram-connect-user')
      : signal<SessionUser | null>(null);
  readonly currentUserName = computed(
    () => getSessionUserDisplayName(this.currentUser()) || 'Panchayat Office',
  );
  readonly currentUserRole = computed(
    () => getSessionUserRoleName(this.currentUser()) || 'Admin',
  );
  readonly currentUserEmail = computed(
    () => this.currentUser()?.email || this.currentUser()?.username || '',
  );
  readonly currentUserUsername = computed(() => this.currentUser()?.username || '');
  readonly currentUserInitials = computed(() =>
    getSessionUserInitials(getSessionUserDisplayName(this.currentUser())),
  );
  readonly currentUserPhotoUrl = computed(() =>
    resolveProfileImageUrl(this.currentUser()?.['photograph']),
  );

  async loadStoredUser(): Promise<SessionUser | null> {
    if (typeof this.storage.getItem !== 'function') return this.currentUser();
    const user = await this.storage.getItem<SessionUser>('gram-connect-user');
    if (typeof this.storage.getItemSignal !== 'function') {
      this.currentUser.set(user);
    }
    return user;
  }

  async updateStoredUser(user: SessionUser): Promise<void> {
    if (typeof this.storage.setItem === 'function') {
      await this.storage.setItem('gram-connect-user', user);
    }
    if (typeof this.storage.getItemSignal !== 'function') {
      this.currentUser.set(user);
    }
  }

  getMyProfile(): Observable<any> {
    return this.apiService.get(API_CONSTANT.userProfile);
  }

  updateMyProfile(formData: FormData): Observable<any> {
    return this.apiService.put(API_CONSTANT.userProfile, formData);
  }

  private isLoggingOut = false;
  private redirectingToLogin = false;

  /** single-flight refresh ke liye */
  private refreshInProgress = false;
  private refreshSubject = new BehaviorSubject<string | null>(null);

  // ---------------------------------------------------------------- API calls

  login(payload: any): Observable<any> {
    return this.apiService
      .post(API_CONSTANT.login, payload)
      .pipe(catchError((error: HttpErrorResponse) => of(error)));
  }

  logout(payload: any): Observable<any> {
    return this.apiService
      .post(API_CONSTANT.logout, payload)
      .pipe(catchError((error: HttpErrorResponse) => of(error)));
  }

  // ------------------------------------------------------------ session setup

  private extractToken(body: any): string {
    return (
      body?.access_token ||
      body?.token ||
      body?.accessToken ||
      body?.data?.access_token ||
      body?.data?.token ||
      body?.data?.accessToken ||
      ''
    );
  }

  private extractRefreshToken(body: any): string | null {
    return (
      body?.refresh_token ||
      body?.refreshToken ||
      body?.data?.refresh_token ||
      body?.data?.refreshToken ||
      null
    );
  }

  setSession(body: any): void {
    const token = this.extractToken(body);
    const rawExpiry = body?.tokenExpiredOn ?? body?.data?.tokenExpiredOn;
    const parsedExpiry = rawExpiry ? new Date(rawExpiry) : undefined;
    const validExpiry =
      parsedExpiry && !Number.isNaN(parsedExpiry.getTime()) && parsedExpiry.getTime() > Date.now()
        ? parsedExpiry
        : undefined;

    if (token) {
      this.cookieService.set('gram-connect-token', token, {
        path: '/',
        secure: false,
        sameSite: 'Lax',
        ...(validExpiry ? { expires: validExpiry } : {}),
      });
    }

    this.storage.setItem('gram-connect-user', body?.data?.user);
    const expiresIn = body?.expires_in ?? body?.data?.expires_in;
    if (expiresIn) {
      this.startTimer(expiresIn);
    }
  }

  startTimer(expiresIn: number): void {
    clearTimeout(this.authRefreshTimeout);
    const timeout = Math.max((expiresIn - 60) * 1000, 0);
    this.authRefreshTimeout = setTimeout(() => {
      this.getFreshToken().subscribe({ error: () => {} });
    }, timeout);
  }

  async restoreSession(): Promise<void> {
    const user: any = await this.storage.getItem('gram-connect-user');
    if (!user?.refresh_token) return;

    const secondsLeft = this.getSecondsLeft();

    if (secondsLeft > 60) {
      this.startTimer(secondsLeft);
    } else {
      await new Promise<void>((resolve) => {
        this.getFreshToken().subscribe({
          next: () => resolve(),
          error: () => resolve(),
        });
      });
    }
  }

  // ------------------------------------------------------------------ refresh

  private refreshAccessToken(): Observable<string> {
    return from(this.storage.getItem('gram-connect-user')).pipe(
      switchMap((user: any) => {
        const refreshToken = this.extractRefreshToken(user);
        if (!refreshToken) {
          return throwError(() => new Error('No refresh token'));
        }
        return this.apiService.post(API_CONSTANT.refreshToken, {
          refresh_token: refreshToken,
        });
      }),
      map((res: any) => {
        const body = res?.body;
        const token = this.extractToken(body);
        if (!(body?.code === 200 || body?.success) || !token) {
          throw new Error(body?.message || 'Refresh failed');
        }
        this.setSession(body);
        return token;
      }),
    );
  }

  getFreshToken(): Observable<string> {
    if (this.refreshInProgress) {
      return this.refreshSubject.pipe(
        filter((t): t is string => !!t),
        take(1),
      );
    }

    this.refreshInProgress = true;
    this.isRefreshing.set(true);
    this.refreshSubject.next(null);

    return this.refreshAccessToken().pipe(
      tap((token) => {
        this.refreshInProgress = false;
        this.isRefreshing.set(false);
        this.refreshSubject.next(token);
      }),
      catchError((err) => {
        this.refreshInProgress = false;
        this.isRefreshing.set(false);
        this.performClientCleanup();
        return throwError(() => err);
      }),
    );
  }

  refreshToken(): void {
    this.getFreshToken().subscribe({ error: () => {} });
  }

  // ------------------------------------------------------------ token helpers

  private getSecondsLeft(): number {
    const token = this.cookieService.get('gram-connect-token');
    if (!token) return 0;
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      return payload.exp - Math.floor(Date.now() / 1000);
    } catch {
      return 0;
    }
  }

  isTokenValid(): boolean {
    return this.getSecondsLeft() > 0;
  }

  async hasSession(): Promise<boolean> {
    const user: any = await this.storage.getItem('gram-connect-user');
    return !!(this.extractRefreshToken(user) || this.cookieService.get('gram-connect-token'));
  }

  clearInvalidToken(): void {
    this.cookieService.delete('gram-connect-token', '/');
    this.storage.removeItem('gram-connect-user');
  }

  // ------------------------------------------------------------------- logout

  async logoutUser(): Promise<void> {
    if (this.isLoggingOut) return;
    this.isLoggingOut = true;

    const user: any = await this.storage.getItem('gram-connect-user');
    const payload = { refresh_token: this.extractRefreshToken(user) };

    this.logout(payload).subscribe({
      next: (res: any) => {
        if (res?.body?.code === 200 || res?.body?.success) {
          this.notificationService.success(res?.body?.message || 'Logged out successfully');
        }
        this.performClientCleanup();
      },
      error: (err) => {
        console.error('Logout error:', err);
        this.performClientCleanup();
      },
    });
  }

  clearSessionSilently(): void {
    clearTimeout(this.authRefreshTimeout);
    this.storage.clear();
    this.cookieService.delete('gram-connect-token', '/');
    this.isLoggingOut = false;
    this.refreshInProgress = false;
    this.isRefreshing.set(false);
  }

  private performClientCleanup(): void {
    if (this.redirectingToLogin) return;
    this.redirectingToLogin = true;

    this.clearSessionSilently();

    this.router.navigate(['/login']).then(() => {
      this.redirectingToLogin = false;
    });
  }

  canMakeApiCalls(): boolean {
    if (this.refreshInProgress) return false;
    if (this.isLoggingOut) return false;
    if (this.redirectingToLogin) return false;
    return true;
  }
}
