import { CommonModule } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Footer } from '../../layout/footer/footer';
import {
  AuthService,
  getSessionUserRoleName,
  SessionUser,
} from '../../services/auth-service/auth-service';
import { NotificationService } from '../../services/notification-service/notificaiton';

@Component({
  selector: 'app-login',
  templateUrl: './login.html',
  styleUrl: './login.scss',
  imports: [CommonModule, Footer, RouterLink],
})
export class Login implements OnInit {
  currentYear = signal(new Date().getFullYear());
  showPassword = signal(false);
  isLoading = signal<boolean>(false);
  isDark = signal<boolean>(false);

  private router = inject(Router);
  private loginService = inject(AuthService);
  private notification = inject(NotificationService);

  form: any = signal({
    email: '',
    password: '',
  });

  errors = signal<Record<string, string | null>>({
    email: null,
    password: null,
  });

  touched = signal<Record<string, boolean>>({
    email: false,
    password: false,
  });

  validators: any = {
    email: [
      (v: string) => (!v?.trim() ? 'Username or email is required' : null),
      (v: string) => {
        const trimmed = v.trim();
        if (trimmed.includes('@')) {
          return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)
            ? null
            : 'Please enter a valid email address (e.g., name@example.com)';
        }
        return /^[A-Za-z0-9._-]{3,}$/.test(trimmed)
          ? null
          : 'Username must be at least 3 characters (letters, numbers, ., _, -)';
      },
    ],
    password: [
      (v: string) => (!v ? 'Password is required' : null),
      (v: string) => (v.length >= 8 ? null : 'Password must be at least 8 characters long'),
    ],
  };

  ngOnInit(): void {
    if (typeof document !== 'undefined') {
      this.isDark.set(document.documentElement.classList.contains('dark'));
    }
    this.checkExistingSession();
  }

  toggleTheme(): void {
    if (typeof document === 'undefined') return;
    const next = !this.isDark();
    this.isDark.set(next);
    document.documentElement.classList.toggle('dark', next);
  }

  setField(field: string, value: string) {
    this.form.update((prev: any) => ({ ...prev, [field]: value }));
    this.touched.update((prev) => ({ ...prev, [field]: true }));
    this.validateField(field);
  }

  validateField(field: string): boolean {
    const value = this.form()[field];
    const rules = this.validators[field];
    for (const rule of rules) {
      const error = rule(value);
      if (error) {
        this.errors.update((prev) => ({ ...prev, [field]: error }));
        return false;
      }
    }
    this.errors.update((prev) => ({ ...prev, [field]: null }));
    return true;
  }

  validateForm(): boolean {
    this.touched.set({ email: true, password: true });
    return Object.keys(this.validators)
      .map((field) => this.validateField(field))
      .every(Boolean);
  }

  togglePasswordVisibility() {
    this.showPassword.update((v) => !v);
  }

  async onSubmit(event: Event) {
    event.preventDefault();
    if (!this.validateForm()) return;

    const formValues = this.form();
    const payload = {
      username: formValues.email.trim(),
      password: formValues.password,
    };

    this.isLoading.set(true);
    this.loginService.login(payload).subscribe({
      next: (res: any) => {
        this.isLoading.set(false);
        if (res?.body?.code === 200 || res?.body?.success) {
          this.notification.success(res?.body?.message || 'Login successful');
          this.loginService.setSession(res.body);
          this.redirectByRole(res.body?.data?.user);
        } else {
          this.notification.error(res?.error?.message || res?.body?.message || 'Login failed');
        }
      },
      error: (err) => {
        this.isLoading.set(false);
        this.notification.error(err?.error?.message || 'Server error');
      },
    });
  }

  redirectByRole(user?: SessionUser | null) {
    const role = getSessionUserRoleName(user ?? this.loginService.currentUser()).toLowerCase();
    if (role === 'spoc') {
      this.router.navigateByUrl('/user/spoc/dashboard');
      return;
    }
    if (role === 'villager') {
      this.router.navigateByUrl('/user/villager/dashboard');
      return;
    }
    this.router.navigateByUrl('/user/dashboard/home');
  }

  private async checkExistingSession() {
    const hasSession = await this.loginService.hasSession();
    if (hasSession) {
      const user = await this.loginService.loadStoredUser();
      this.redirectByRole(user);
    } else {
      this.loginService.clearSessionSilently();
    }
  }

  clearSession() {
    this.loginService.logoutUser();
  }

  goToMarketplace() {
    this.router.navigate(['/marketplace']);
  }
}
