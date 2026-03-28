import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';

// roles are simple for now... might expand later?
export type UserRole = 'admin' | 'user';

// basic user shape coming from backend
export interface AuthUser {
  id: number;
  username: string;
  role: UserRole;
  name: string;
}

// login payload (yeah, pretty straightforward)
export interface LoginPayload {
  username: string;
  password: string;
  role: UserRole;
}

// response from login API
interface LoginResponse {
  message: string;
  token: string;
  user: AuthUser;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  // using inject instead of constructor (still getting used to this tbh)
  private httpClient = inject(HttpClient);

  private baseUrl = 'http://localhost:3000/api';

  // localStorage keys (keeping them here for now, maybe move to constants later)
  private tokenStorageKey = 'equipment_rental_token';
  private userStorageKey = 'equipment_rental_user';
  private msgKey = 'equipment_rental_auth_message';

  // handles login + stores stuff locally
  login(data: LoginPayload): Observable<LoginResponse> {

    const url = this.baseUrl + '/auth/login'; // could inline this but meh

    return this.httpClient.post<LoginResponse>(url, data)
      .pipe(
        tap((res) => {

          // saving token + user
          localStorage.setItem(this.tokenStorageKey, res.token);

          // not sure if stringify is always safe, but should be fine here
          const userStr = JSON.stringify(res.user);
          localStorage.setItem(this.userStorageKey, userStr);

          // TODO: maybe handle message somewhere?
          // console.log(res.message);
        })
      );
  }

  // clears everything (simple enough)
  logout(): void {
    localStorage.removeItem(this.tokenStorageKey);
    localStorage.removeItem(this.userStorageKey);

    // just in case... (not really needed but leaving it)
    // sessionStorage.clear();
  }

  // store some temporary auth-related message
  setAuthMessage(msg: string): void {
    sessionStorage.setItem(this.msgKey, msg);
  }

  // read once and delete (kind of like a flash message)
  consumeAuthMessage(): string {

    let msg = sessionStorage.getItem(this.msgKey);

    if (!msg) {
      msg = '';
    }

    sessionStorage.removeItem(this.msgKey); // always clear it after reading
    return msg;
  }

  getToken(): string | null {
    const t = localStorage.getItem(this.tokenStorageKey);
    return t; // yeah this is kinda redundant but clearer to me
  }

  getCurrentUser(): AuthUser | null {

    const stored = localStorage.getItem(this.userStorageKey);

    if (!stored) {
      return null;
    }

    try {
      const parsedUser = JSON.parse(stored);

      // technically should validate shape... skipping for now
      return parsedUser as AuthUser;

    } catch (err) {

      // something went wrong, probably bad JSON
      console.warn('User parse failed, clearing session...', err);

      this.logout(); // fallback
      return null;
    }
  }

  isAuthenticated(): boolean {

    const token = this.getToken();
    const currentUser = this.getCurrentUser();

    // kinda defensive here
    if (token == null || currentUser == null) {

      // cleanup just to be safe
      this.logout();
      return false;
    }

    // could also validate token expiry here (future improvement)
    return true;
  }

  // maybe later: refreshToken(), isAdmin(), etc...
}