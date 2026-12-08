import { Component, inject, OnInit, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth-service/auth-service';

@Component({
  selector: 'app-header',
  imports: [RouterLink],
  templateUrl: './header.html',
  styleUrl: './header.scss',
})
export class Header implements OnInit {
  private readonly authService = inject(AuthService);

  toggleSidebar = output<void>();
  isDark = signal(false);

  protected readonly userName = this.authService.currentUserName;
  protected readonly userRole = this.authService.currentUserRole;
  protected readonly userEmail = this.authService.currentUserEmail;
  protected readonly userInitials = this.authService.currentUserInitials;
  protected readonly userPhotoUrl = this.authService.currentUserPhotoUrl;

  ngOnInit(): void {
    void this.authService.loadStoredUser();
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
