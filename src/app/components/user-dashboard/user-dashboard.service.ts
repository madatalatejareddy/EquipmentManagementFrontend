import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

export interface AvailableEquipmentItem {
  id: number;
  name: string;
  category: string;
  serialNumber: string;
  conditionStatus: string;
  quantity: number;
}

export interface RentalRecord {
  id: number;
  equipmentId: number;
  equipmentName: string;
  category: string;
  serialNumber: string;
  conditionStatus: string;
  rentalDays: number;
  rentedAt: string;
  dueDate: string;
  returnedAt: string | null;
  overdue: boolean;
}

export interface RentalPayload {
  equipmentId: number;
  rentalDays: number;
}

@Injectable({
  providedIn: 'root'
})
export class UserDashboardService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:3000/api/user';

  searchEquipment(filters: {
    search: string;
    category: string;
    condition: string;
  }): Observable<AvailableEquipmentItem[]> {
    let params = new HttpParams();

    if (filters.search.trim()) {
      params = params.set('search', filters.search.trim());
    }

    if (filters.category.trim()) {
      params = params.set('category', filters.category.trim());
    }

    if (filters.condition.trim()) {
      params = params.set('condition', filters.condition.trim());
    }

    return this.http.get<AvailableEquipmentItem[]>(`${this.apiUrl}/equipment`, { params });
  }

  getRentals(): Observable<RentalRecord[]> {
    return this.http.get<RentalRecord[]>(`${this.apiUrl}/rentals`);
  }

  rentEquipment(payload: RentalPayload): Observable<RentalRecord> {
    return this.http.post<RentalRecord>(`${this.apiUrl}/rentals`, payload);
  }

  returnRental(rentalId: number): Observable<RentalRecord> {
    return this.http.post<RentalRecord>(`${this.apiUrl}/rentals/${rentalId}/return`, {});
  }
}
