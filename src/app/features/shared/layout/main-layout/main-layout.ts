import { Component, inject, OnInit, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { ADMIN_MENU, AdminMenuItem } from '../../constant/menu';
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

  protected readonly menuItems = ADMIN_MENU;
  protected readonly isSidebarCollapsed = signal(false);
  protected readonly isMobileSidebarOpen = signal(false);
  protected readonly openSubmenuName = signal<string | null>(null);

  ngOnInit(): void {
    this.syncOpenSubmenuWithUrl(this.router.url);
    this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe((event) => {
        this.syncOpenSubmenuWithUrl(event.urlAfterRedirects);
      });
  }

  private syncOpenSubmenuWithUrl(url: string): void {
    const matchedParent = this.menuItems.find((item) =>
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
