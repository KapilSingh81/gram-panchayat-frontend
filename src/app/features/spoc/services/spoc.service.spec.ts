import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { API_CONSTANT } from '../../shared/constant/api.constant';
import { HttpService } from '../../shared/services/http.services.ts/http.services';
import {
  extractServiceIssueList,
  getIssueStatusLabel,
  normalizeIssueStatus,
  SpocService,
} from './spoc.service';

describe('SpocService', () => {
  let service: SpocService;
  let httpServiceSpy: {
    get: ReturnType<typeof vi.fn>;
    post: ReturnType<typeof vi.fn>;
    put: ReturnType<typeof vi.fn>;
    patch: ReturnType<typeof vi.fn>;
    delete: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    httpServiceSpy = {
      get: vi.fn(() => of({ body: { success: true, data: {} } })),
      post: vi.fn(() => of({ body: { success: true, data: {} } })),
      put: vi.fn(() => of({ body: { success: true, data: {} } })),
      patch: vi.fn(() => of({ body: { success: true, data: {} } })),
      delete: vi.fn(() => of({ body: { success: true } })),
    };

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        { provide: HttpService, useValue: httpServiceSpy },
      ],
    });
    service = TestBed.inject(SpocService);
  });

  it('should call spoc/dashboard, spoc/villages, and spoc/villagers with query params', () => {
    service.getSpocDashboard({ villageId: 'v-1', categoryId: 'c-1', fromDate: '2026-12-01' });
    expect(httpServiceSpy.get).toHaveBeenCalledWith(
      API_CONSTANT.spocDashboard,
      expect.objectContaining({ params: expect.anything() }),
    );
    const params = httpServiceSpy.get.mock.calls[0][1].params;
    expect(params.get('villageId')).toBe('v-1');
    expect(params.get('categoryId')).toBe('c-1');
    expect(params.get('fromDate')).toBe('2026-12-01');

    service.getSpocVillages();
    expect(httpServiceSpy.get).toHaveBeenCalledWith(
      API_CONSTANT.spocVillages,
      expect.objectContaining({ params: expect.anything() }),
    );

    service.getSpocVillagersList({ villageId: 'v-1', status: 'true' });
    expect(httpServiceSpy.get).toHaveBeenCalledWith(
      API_CONSTANT.spocVillagers,
      expect.objectContaining({ params: expect.anything() }),
    );
    const villagerParams = httpServiceSpy.get.mock.calls[2][1].params;
    expect(villagerParams.get('villageId')).toBe('v-1');
    expect(villagerParams.get('status')).toBe('true');
  });

  it('should call service-issue CRUD & status endpoints', () => {
    service.createServiceIssue({
      villageId: 'v-1',
      villagerId: 'vil-1',
      categoryId: 'cat-1',
      remarks: 'Handpump repair',
    });
    expect(httpServiceSpy.post).toHaveBeenCalledWith(API_CONSTANT.serviceIssueCreate, {
      villageId: 'v-1',
      villagerId: 'vil-1',
      categoryId: 'cat-1',
      remarks: 'Handpump repair',
    });

    service.updateServiceIssueStatus('iss-1', {
      status: 'COMPLETED',
      statusRemarks: 'Resolved',
    });
    expect(httpServiceSpy.patch).toHaveBeenCalledWith(
      `${API_CONSTANT.serviceIssueStatus}/iss-1`,
      { status: 'COMPLETED', statusRemarks: 'Resolved' },
    );

    service.deleteServiceIssue('iss-1');
    expect(httpServiceSpy.delete).toHaveBeenCalledWith(
      `${API_CONSTANT.serviceIssueDelete}/iss-1`,
    );
  });

  it('should normalize status aliases and extract service issue list formats', () => {
    expect(normalizeIssueStatus('OPEN')).toBe('PENDING');
    expect(normalizeIssueStatus('CLOSED')).toBe('COMPLETED');
    expect(normalizeIssueStatus('CANCEL')).toBe('CANCELLED');
    expect(getIssueStatusLabel('CLOSED')).toBe('Completed');

    const arrayResult = extractServiceIssueList({
      success: true,
      data: [{ id: '1', status: 'PENDING' }],
    });
    expect(arrayResult.items.length).toBe(1);
    expect(arrayResult.isServerPaginated).toBe(false);

    const pagedResult = extractServiceIssueList({
      success: true,
      data: {
        rows: [{ id: '1', status: 'PENDING' }],
        total: 15,
        totalPages: 2,
      },
    });
    expect(pagedResult.items.length).toBe(1);
    expect(pagedResult.total).toBe(15);
    expect(pagedResult.isServerPaginated).toBe(true);
  });
});
