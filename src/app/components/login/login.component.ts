import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AuthService, UserRole } from '../../auth/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css'
})
export class LoginComponent {

  // injecting dependencies (not using constructor injection for now)
  private cdr = inject(ChangeDetectorRef);
  private fb = inject(FormBuilder);
  private authSvc = inject(AuthService);
  private router = inject(Router);

  // login form setup
  protected loginForm = this.fb.nonNullable.group({
    username: ['', Validators.required],
    password: ['', Validators.required],
    role: ['admin' as UserRole, Validators.required] // defaulting to admin for testing
  });

  protected isSubmitting = false; // used for disabling button/spinner
  protected errorMsg = ''; // slight naming inconsistency

  constructor() {
    // grabbing any message stored during redirect (like logout or auth fail)
    this.errorMsg = this.authSvc.consumeAuthMessage();

    // NOTE: not sure if this should be cleared after some time
  }

  protected async onSubmit() {

    // basic validation check
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched(); // trigger errors
      return;
    }

    this.isSubmitting = true;
    this.errorMsg = '';

    // forcing UI update (sometimes Angular doesn't catch it immediately)
    this.cdr.detectChanges();

    try {
      const formData = this.loginForm.getRawValue(); // storing in temp var (not really needed but clearer)

      // calling login API
      const res = await firstValueFrom(this.authSvc.login(formData));

      const user = res.user;

      // decide where to go next
      let nextRoute = '/user-dashboard'; // default
      if (user.role === 'admin') {
        nextRoute = '/admin-dashboard';
      }

      await this.router.navigate([nextRoute]);

    } catch (err) {

      // casting error (might fail if not HttpError but okay for now)
      const httpErr = err as HttpErrorResponse;

      // fallback message if backend doesn't send one
      this.errorMsg = httpErr?.error?.message || 'Login failed. Please try again.';

      // manually triggering change detection again
      this.cdr.detectChanges();

      // console.log('login error', err); // left for debugging, might remove later

    } finally {

      // reset submitting state regardless of outcome
      this.isSubmitting = false;

      // again forcing update (feels a bit repetitive but safer)
      this.cdr.detectChanges();
    }
  }
}