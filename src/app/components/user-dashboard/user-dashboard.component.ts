import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../auth/auth.service';
import {
  AvailableEquipmentItem,
  RentalRecord,
  UserDashboardService
} from './user-dashboard.service';

@Component({
  selector: 'app-user-dashboard',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './user-dashboard.component.html',
  styleUrls: ['../shared/dashboard.component.css', './user-dashboard.component.css']
})
export class UserDashboardComponent {

  // services (keeping inject style for now, seems cleaner than constructor)
  private fb = inject(FormBuilder);
  private authSvc = inject(AuthService);
  private userSvc = inject(UserDashboardService);
  private router = inject(Router);

  // current logged in user
  protected user = this.authSvc.getCurrentUser();

  // filter form (might expand later with more filters)
  protected filterForm = this.fb.nonNullable.group({
    search: [''],
    category: [''],
    condition: [''],
    rentalDays: [7, [Validators.required, Validators.min(1), Validators.max(30)]] // 30 days max for now
  });

  // state signals
  protected equipmentList = signal<AvailableEquipmentItem[]>([]);
  protected rentalList = signal<RentalRecord[]>([]);

  protected equipmentMsg = signal('');
  protected equipmentErr = signal('');

  protected rentalMsg = signal('');
  protected rentalErr = signal('');

  protected isLoadingEquip = signal(false);
  protected isLoadingRentals = signal(false);

  // active rentals (not returned yet)
  protected currentRentals = computed(() => {
    return this.rentalList().filter(r => !r.returnedAt);
  });

  // past rentals
  protected rentalHistory = computed(() => {
    return this.rentalList().filter(r => !!r.returnedAt);
  });

  constructor() {
    // initial data load
    this.loadEquipment();
    this.loadRentals();
  }

  protected logout() {
    this.authSvc.logout();
    this.router.navigate(['/login']); // redirect after logout
  }

  // trigger search manually
  protected searchEquipment() {
    this.loadEquipment();
  }

  protected clearFilters() {

    // preserving rentalDays (not sure if users expect this but feels nicer)
    const days = this.filterForm.controls.rentalDays.getRawValue();

    this.filterForm.reset({
      search: '',
      category: '',
      condition: '',
      rentalDays: days
    });

    this.loadEquipment();
  }

  protected rentEquipment(item: AvailableEquipmentItem) {

    // validate rental days first
    if (this.filterForm.controls.rentalDays.invalid) {
      this.filterForm.controls.rentalDays.markAsTouched();
      return;
    }

    // clearing previous messages (a bit repetitive but avoids weird UI issues)
    this.equipmentMsg.set('');
    this.equipmentErr.set('');
    this.rentalMsg.set('');
    this.rentalErr.set('');

    const days = this.filterForm.controls.rentalDays.getRawValue(); // temp var

    this.userSvc.rentEquipment({
      equipmentId: item.id,
      rentalDays: days
    }).subscribe({
      next: (rental) => {

        // success messages (could unify later)
        this.equipmentMsg.set(item.name + ' rented successfully.');
        this.rentalMsg.set(
          rental.equipmentName + ' is due on ' + this.formatDate(rental.dueDate)
        );

        // reload everything (not the most efficient but keeps state simple)
        this.loadEquipment();
        this.loadRentals();
      },
      error: (err) => {
        this.equipmentErr.set(err?.error?.message || 'Unable to rent equipment.');
      }
    });
  }

  protected returnRental(rental: RentalRecord) {

    // reset messages
    this.rentalMsg.set('');
    this.rentalErr.set('');
    this.equipmentMsg.set('');
    this.equipmentErr.set('');

    this.userSvc.returnRental(rental.id).subscribe({
      next: (updated) => {

        this.rentalMsg.set(updated.equipmentName + ' returned successfully.');

        // reload lists again
        this.loadEquipment();
        this.loadRentals();
      },
      error: (err) => {
        this.rentalErr.set(err?.error?.message || 'Unable to return equipment.');
      }
    });
  }

  // formatting helpers (could move to a util later maybe)
  protected formatDate(val: string): string {
    const d = new Date(val);
    return d.toLocaleDateString();
  }

  protected formatDateTime(val: string): string {
    const d = new Date(val);
    return d.toLocaleString();
  }

  // ---------------- LOADERS ----------------

  private loadEquipment() {

    this.isLoadingEquip.set(true);
    this.equipmentErr.set('');

    const filters = {
      search: this.filterForm.controls.search.getRawValue(),
      category: this.filterForm.controls.category.getRawValue(),
      condition: this.filterForm.controls.condition.getRawValue()
    };

    this.userSvc.searchEquipment(filters).subscribe({
      next: (items) => {

        this.equipmentList.set(items);

        this.isLoadingEquip.set(false);
      },
      error: (err) => {

        // fallback: empty list
        this.equipmentList.set([]);

        this.equipmentErr.set(err?.error?.message || 'Unable to load equipment.');

        this.isLoadingEquip.set(false);
      }
    });
  }

  private loadRentals() {

    this.isLoadingRentals.set(true);
    this.rentalErr.set('');

    this.userSvc.getRentals().subscribe({
      next: (list) => {

        this.rentalList.set(list);

        this.isLoadingRentals.set(false);
      },
      error: (err) => {

        this.rentalList.set([]); // fallback

        this.rentalErr.set(err?.error?.message || 'Unable to load rental records.');

        this.isLoadingRentals.set(false);
      }
    });
  }
}