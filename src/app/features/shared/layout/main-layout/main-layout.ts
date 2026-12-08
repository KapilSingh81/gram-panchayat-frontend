import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { ADMIN_MENU, AdminMenuItem, SPOC_MENU, VILLAGER_MENU } from '../../constant/menu';
import { AuthService } from '../../services/auth-service/auth-service';
import { Footer } from '../footer/footer';
import { Header } from '../header/header';

@Component({
  selector: 'app-main-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Header, Footer],
  templateUrl: './main-layout.html',
  styleUrl: './main-layout.scss',
})
export class MainLayout implements OnInit {
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);

  protected readonly isSidebarCollapsed = signal(false);
  protected readonly isMobileSidebarOpen = signal(false);
  protected readonly openSubmenuName = signal<string | null>(null);

  protected readonly userName = this.authService.currentUserName;
  protected readonly userRole = this.authService.currentUserRole;
  protected readonly userEmail = this.authService.currentUserEmail;
  protected readonly userUsername = this.authService.currentUserUsername;
  protected readonly userInitials = this.authService.currentUserInitials;
  protected readonly userPhotoUrl = this.authService.currentUserPhotoUrl;
  protected readonly isSpocUser = computed(
    () => this.userRole().trim().toLowerCase() === 'spoc',
  );
  protected readonly isVillagerUser = computed(
    () => this.userRole().trim().toLowerCase() === 'villager',
  );
  protected readonly menuItems = computed<AdminMenuItem[]>(() => {
    if (this.isSpocUser()) return SPOC_MENU;
    if (this.isVillagerUser()) return VILLAGER_MENU;
    return ADMIN_MENU;
  });
  protected readonly homePath = computed(() => {
    if (this.isSpocUser()) return '/user/spoc/dashboard';
    if (this.isVillagerUser()) return '/user/villager/dashboard';
    return '/user/dashboard/home';
  });
  protected readonly portalLabel = computed(() => `${this.userRole()} Portal`);

  ngOnInit(): void {
    void this.authService.loadStoredUser();
    this.syncOpenSubmenuWithUrl(this.router.url);
    this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe((event) => {
        this.syncOpenSubmenuWithUrl(event.urlAfterRedirects);
      });
  }

  private syncOpenSubmenuWithUrl(url: string): void {
    const matchedParent = this.menuItems().find((item) =>
      item.subNav.some((sub) => url.startsWith(sub.path)),
    );
    if (matchedParent) {
      this.openSubmenuName.set(matchedParent.name);
    }
  }

  onToggleSidebar(): void {
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      this.isMobileSidebarOpen.update((open) => !open);
    } else {
      this.isSidebarCollapsed.update((collapsed) => !collapsed);
    }
  }

  closeMobileSidebar(): void {
    this.isMobileSidebarOpen.set(false);
  }

  toggleSubmenu(item: AdminMenuItem): void {
    if (this.isSidebarCollapsed()) {
      this.isSidebarCollapsed.set(false);
      this.openSubmenuName.set(item.name);
      return;
    }

    this.openSubmenuName.update((current) => (current === item.name ? null : item.name));
  }

  isSubmenuOpen(item: AdminMenuItem): boolean {
    return this.openSubmenuName() === item.name;
  }

  isParentActive(item: AdminMenuItem): boolean {
    const currentUrl = this.router.url;
    return item.subNav.some((sub) => currentUrl.startsWith(sub.path));
  }
}
