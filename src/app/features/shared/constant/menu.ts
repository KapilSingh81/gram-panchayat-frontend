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
      {
        name: 'User Master (All Roles)',
        path: '/user/master/user/list',
      },
    ],
    color: '#0284c7',
  },
  {
    name: 'My Profile',
    iconPath:
      'M12 12c2.7 0 4.8-2.1 4.8-4.8S14.7 2.4 12 2.4 7.2 4.5 7.2 7.2 9.3 12 12 12zm0 2.4c-3.2 0-9.6 1.6-9.6 4.8v2.4h19.2v-2.4c0-3.2-6.4-4.8-9.6-4.8z',
    path: '/user/profile',
    subNav: [],
    color: '#0d9488',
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
  {
    name: 'My Profile',
    iconPath:
      'M12 12c2.7 0 4.8-2.1 4.8-4.8S14.7 2.4 12 2.4 7.2 4.5 7.2 7.2 9.3 12 12 12zm0 2.4c-3.2 0-9.6 1.6-9.6 4.8v2.4h19.2v-2.4c0-3.2-6.4-4.8-9.6-4.8z',
    path: '/user/profile',
    subNav: [],
    color: '#0d9488',
  },
];

export const VILLAGER_MENU: AdminMenuItem[] = [
  {
    name: 'Dashboard',
    iconPath:
      'M4 13h6a1 1 0 0 0 1-1V4a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1zm0 8h6a1 1 0 0 0 1-1v-4a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v4a1 1 0 0 0 1 1zm10 0h6a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-6a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1zm0-18v4a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V4a1 1 0 0 0-1-1h-6a1 1 0 0 0-1 1z',
    path: '/user/villager/dashboard',
    subNav: [],
    color: '#15803d',
  },
  {
    name: 'My Crops & Stock',
    iconPath:
      'M12 2C7.03 2 3 6.03 3 11c0 3.74 2.28 6.95 5.53 8.31L12 22l3.47-2.69C18.72 17.95 21 14.74 21 11c0-4.97-4.03-9-9-9zm0 14c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5z',
    path: '/user/villager/products',
    subNav: [],
    color: '#16a34a',
  },
  {
    name: 'Incoming Orders',
    iconPath:
      'M19 3H5c-1.1 0-2 .9-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5c0-1.1-.9-2-2-2zm-2 10H7v-2h10v2zm0-4H7V7h10v2zm-4 8H7v-2h6v2z',
    path: '/user/villager/orders',
    subNav: [],
    color: '#d97706',
  },
  {
    name: 'Field Geofence',
    iconPath:
      'M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z',
    path: '/user/villager/fields',
    subNav: [],
    color: '#0d9488',
  },
  {
    name: 'Service Issues',
    iconPath:
      'M9 2a1 1 0 0 0-1 1H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2h-2a1 1 0 0 0-1-1H9zm0 2h6v1H9V4zm-1 5h8v2H8V9zm0 4h8v2H8v-2zm0 4h5v2H8v-2z',
    path: '/user/villager/service-issue',
    subNav: [],
    color: '#ea580c',
  },
  {
    name: 'E-Commerce Store',
    iconPath:
      'M7 18c-1.1 0-1.99.9-1.99 2S5.9 22 7 22s2-.9 2-2-.9-2-2-2zM1 2v2h2l3.6 7.59-1.35 2.45c-.16.28-.25.61-.25.96 0 1.1.9 2 2 2h12v-2H7.42c-.14 0-.25-.11-.25-.25l.03-.12.9-1.63h7.45c.75 0 1.41-.41 1.75-1.03l3.58-6.49A1.003 1.003 0 0 0 20 4H5.21l-.94-2H1zm16 16c-1.1 0-1.99.9-1.99 2s.89 2 1.99 2 2-.9 2-2-.9-2-2-2z',
    path: '/marketplace',
    subNav: [],
    color: '#0284c7',
  },
  {
    name: 'My Profile',
    iconPath:
      'M12 12c2.7 0 4.8-2.1 4.8-4.8S14.7 2.4 12 2.4 7.2 4.5 7.2 7.2 9.3 12 12 12zm0 2.4c-3.2 0-9.6 1.6-9.6 4.8v2.4h19.2v-2.4c0-3.2-6.4-4.8-9.6-4.8z',
    path: '/user/profile',
    subNav: [],
    color: '#0d9488',
  },
];
