import { Component, signal } from '@angular/core';
import { SearchableSelect } from '../../../../shared/components/searchable-select/searchable-select';

@Component({
  selector: 'app-dashboard',
  imports: [SearchableSelect],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class Dashboard {
  protected readonly wardOptions = [
    'Ward 01 — Ramnagar',
    'Ward 02 — Shantinagar',
    'Ward 03 — Vikaspuram',
  ];
  protected readonly selectedWard = signal<string>('Ward 01 — Ramnagar');
  protected readonly statCards = [
    {
      label: 'Registered Households',
      value: '1,482',
      meta: '+3.4% vs last quarter',
      icon: 'fa-solid fa-house-chimney-user',
      accentClass: 'bg-gp-primary-50 text-gp-primary-700 dark:bg-gp-primary-950/70 dark:text-gp-primary-300',
      badgeClass: 'gp-badge-success',
    },
    {
      label: 'Active Welfare Schemes',
      value: '18',
      meta: '6 central • 12 state',
      icon: 'fa-solid fa-hand-holding-heart',
      accentClass: 'bg-gp-saffron-50 text-gp-saffron-600 dark:bg-gp-saffron-900/30 dark:text-gp-saffron-300',
      badgeClass: 'gp-badge-info',
    },
    {
      label: 'Certificates Pending',
      value: '24',
      meta: 'Avg turnaround 48h',
      icon: 'fa-solid fa-file-signature',
      accentClass: 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300',
      badgeClass: 'gp-badge-warning',
    },
    {
      label: 'Annual Grant Utilized',
      value: '78.5%',
      meta: '₹42.6L of ₹54.2L',
      icon: 'fa-solid fa-indian-rupee-sign',
      accentClass: 'bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300',
      badgeClass: 'gp-badge-neutral',
    },
  ];

  protected readonly citizenServices = [
    {
      title: 'Birth & Death Certificates',
      desc: 'Civil registration & digital issuance',
      icon: 'fa-solid fa-certificate',
      tone: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
    },
    {
      title: 'Property & Water Tax',
      desc: 'Ward assessment & e-Receipt collection',
      icon: 'fa-solid fa-droplet',
      tone: 'bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300',
    },
    {
      title: 'Grievance Redressal',
      desc: 'Citizen complaint tracking & SLA alerts',
      icon: 'fa-solid fa-bullhorn',
      tone: 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300',
    },
    {
      title: 'Development Works',
      desc: 'Road, solar, sanitation & MGNREGA works',
      icon: 'fa-solid fa-trowel-bricks',
      tone: 'bg-orange-50 text-orange-700 dark:bg-orange-950/60 dark:text-orange-300',
    },
  ];

  protected readonly recentRequests = [
    {
      id: 'GP-2026-0412',
      applicant: 'Rameshwar Prasad',
      ward: 'Ward 03',
      service: 'Residence Certificate',
      date: '02 Dec 2026',
      status: 'Approved',
      badgeClass: 'gp-badge-success',
    },
    {
      id: 'GP-2026-0413',
      applicant: 'Sunita Devi',
      ward: 'Ward 07',
      service: 'Drinking Water Connection',
      date: '02 Dec 2026',
      status: 'Under Review',
      badgeClass: 'gp-badge-warning',
    },
    {
      id: 'GP-2026-0414',
      applicant: 'Mahesh Kumar Verma',
      ward: 'Ward 01',
      service: 'Streetlight Repair',
      date: '01 Dec 2026',
      status: 'Urgent',
      badgeClass: 'gp-badge-danger',
    },
    {
      id: 'GP-2026-0415',
      applicant: 'Kamla Rawat',
      ward: 'Ward 05',
      service: 'PM Awas Verification',
      date: '01 Dec 2026',
      status: 'Scheduled',
      badgeClass: 'gp-badge-info',
    },
  ];
}
