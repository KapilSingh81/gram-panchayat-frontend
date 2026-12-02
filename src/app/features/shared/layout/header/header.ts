import { Component, inject, OnInit, output, signal } from '@angular/core';
import { AuthService } from '../../services/auth-service/auth-service';

@Component({
  selector: 'app-header',
  imports: [],
  templateUrl: './header.html',
  styleUrl: './header.scss',
})
export class Header implements OnInit {
  private readonly authService = inject(AuthService);

  toggleSidebar = output<void>();
  isDark = signal(false);

  ngOnInit(): void {
    if (typeof document !== 'undefined') {
      this.isDark.set(document.documentElement.classList.contains('dark'));
    }
  }

  toggleTheme(): void {
    if (typeof document === 'undefined') return;
    const next = !this.isDark();
    this.isDark.set(next);
    document.documentElement.classList.toggle('dark', next);
  }

  onLogout(): void {
    this.authService.logoutUser();
  }
}
