import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface EquipmentItem {
  id: number;
  name: string;
  category: string;
  serialNumber: string;
  conditionStatus: string;
  quantity: number;
}

export interface EquipmentPayload {
  name: string;
  category: string;
  serialNumber: string;
  conditionStatus: string;
  quantity: number;
}

export interface ManagedUser {
  id: number;
  name: string;
  email: string;
  username: string;
  role: 'admin' | 'user';
}

export interface ManagedUserPayload {
  name: string;
  email: string;
  username: string;
  role: 'admin' | 'user';
  password: string;
}

@Injectable({
  providedIn: 'root'
})
export class AdminDashboardService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:3000/api/admin';

  getEquipment(): Observable<EquipmentItem[]> {
    return this.http.get<EquipmentItem[]>(`${this.apiUrl}/equipment`);
  }

  addEquipment(payload: EquipmentPayload): Observable<EquipmentItem> {
    return this.http.post<EquipmentItem>(`${this.apiUrl}/equipment`, payload);
  }

  updateEquipment(id: number, payload: EquipmentPayload): Observable<EquipmentItem> {
    return this.http.put<EquipmentItem>(`${this.apiUrl}/equipment/${id}`, payload);
  }

  deleteEquipment(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/equipment/${id}`);
  }

  getUsers(): Observable<ManagedUser[]> {
    return this.http.get<ManagedUser[]>(`${this.apiUrl}/users`);
  }

  addUser(payload: ManagedUserPayload): Observable<ManagedUser> {
    return this.http.post<ManagedUser>(`${this.apiUrl}/users`, payload);
  }

  updateUser(id: number, payload: ManagedUserPayload): Observable<ManagedUser> {
    return this.http.put<ManagedUser>(`${this.apiUrl}/users/${id}`, payload);
  }

  deleteUser(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/users/${id}`);
  }
}
