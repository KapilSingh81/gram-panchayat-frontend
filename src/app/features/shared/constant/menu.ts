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
