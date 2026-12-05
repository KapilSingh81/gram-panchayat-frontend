export interface AdminMenuSubItem {
  name: string;
  path: string;
}

export interface AdminMenuItem {
  name: string;
  iconPath: string;
  path?: string;
  subNav: AdminMenuSubItem[];
  color?: string;
}

export const ADMIN_MENU: AdminMenuItem[] = [
  {
    name: 'Dashboard',
    iconPath:
      'M4 13h6a1 1 0 0 0 1-1V4a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1zm0 8h6a1 1 0 0 0 1-1v-4a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v4a1 1 0 0 0 1 1zm10 0h6a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-6a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1zm0-18v4a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V4a1 1 0 0 0-1-1h-6a1 1 0 0 0-1 1z',
    path: '/user/dashboard/home',
    subNav: [],
    color: '#15803d',
  },
  {
    name: 'Master',
    iconPath:
      'M3 5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5zm0 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-3zm0 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v1a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-1z',
    subNav: [
      {
        name: 'State Master',
        path: '/user/master/state/list',
      },
      {
        name: 'District Master',
        path: '/user/master/district/list',
      },
      {
        name: 'Sub-District Master',
        path: '/user/master/sub-district/list',
      },
      {
        name: 'Block Master',
        path: '/user/master/block/list',
      },
      {
        name: 'Gram Panchayat Master',
        path: '/user/master/gram-panchayat/list',
      },
      {
        name: 'Village Master',
        path: '/user/master/village/list',
      },
      {
        name: 'SPOC Master',
        path: '/user/master/spoc/list',
      },
      {
        name: 'Stakeholder Master',
        path: '/user/master/stakeholder/list',
      },
      {
        name: 'Villager Master',
        path: '/user/master/villager/list',
      },
    ],
    color: '#0284c7',
  },
];

export const SPOC_MENU: AdminMenuItem[] = [
  {
    name: 'Dashboard',
    iconPath:
      'M4 13h6a1 1 0 0 0 1-1V4a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1zm0 8h6a1 1 0 0 0 1-1v-4a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v4a1 1 0 0 0 1 1zm10 0h6a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-6a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1zm0-18v4a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V4a1 1 0 0 0-1-1h-6a1 1 0 0 0-1 1z',
    path: '/user/spoc/dashboard',
    subNav: [],
    color: '#15803d',
  },
  {
    name: 'Service Issues',
    iconPath:
      'M9 2a1 1 0 0 0-1 1H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2h-2a1 1 0 0 0-1-1H9zm0 2h6v1H9V4zm-1 5h8v2H8V9zm0 4h8v2H8v-2zm0 4h5v2H8v-2z',
    path: '/user/spoc/service-issue',
    subNav: [],
    color: '#d97706',
  },
  {
    name: 'Villagers',
    iconPath:
      'M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z',
    path: '/user/spoc/villagers',
    subNav: [],
    color: '#0284c7',
  },
];
