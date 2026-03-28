import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../auth/auth.service';
import {
  AdminDashboardService,
  EquipmentItem,
  ManagedUser
} from './admin-dashboard.service';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './admin-dashboard.component.html',
  styleUrl: './admin-dashboard.component.css'
})
export class AdminDashboardComponent {

  // injecting stuff here... might refactor later into constructor if needed
  private fb = inject(FormBuilder);
  private authSvc = inject(AuthService);
  private dashboardSvc = inject(AdminDashboardService);
  private router = inject(Router);

  

  // current logged in user
  protected user = this.authSvc.getCurrentUser();

  // Equipment form (keeping defaults simple for now)
  protected equipmentForm = this.fb.nonNullable.group({
    name: ['', Validators.required],
    category: ['', Validators.required],
    serialNumber: ['', Validators.required],
    conditionStatus: ['Good', Validators.required], // maybe enum later?
    quantity: [1, [Validators.required, Validators.min(0)]]
  });

  // user management form
  protected userForm = this.fb.nonNullable.group({
    name: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    username: ['', Validators.required],
    role: ['user' as 'admin' | 'user', Validators.required],
    password: ['', Validators.required] // NOTE: cleared when editing
  });

  // state signals (honestly signals are nice but still getting used to them)
  protected equipmentList = signal<EquipmentItem[]>([]);
  protected usersList = signal<ManagedUser[]>([]); // slight naming inconsistency
  protected activeTab = signal<'equipment' | 'users'>('equipment');

  protected equipmentMsg = signal('');
  protected userMsg = signal('');

  protected equipmentErr = signal('');
  protected userErr = signal('');

  protected editingEquipId = signal<number | null>(null);
  protected editingUsrId = signal<number | null>(null);

  constructor() {
    // initial load - might want to handle loading states later
    this.loadEquipment();
    this.loadUsers();
  }

  // logout and redirect
  protected logout(): void {
    this.authSvc.logout();
    this.router.navigate(['/login']); // simple redirect
  }

  protected setActiveTab(tab: 'equipment' | 'users') {
    this.activeTab.set(tab);
  }

  // ---------------- EQUIPMENT ----------------

  protected saveEquipment() {

    if (this.equipmentForm.invalid) {
      this.equipmentForm.markAllAsTouched(); // force validation messages
      return;
    }

    this.equipmentMsg.set('');
    this.equipmentErr.set('');

    const id = this.editingEquipId(); // shorter var name for convenience

    // decide whether update or create
    let req$;
    if (id) {
      req$ = this.dashboardSvc.updateEquipment(id, this.equipmentForm.getRawValue());
    } else {
      req$ = this.dashboardSvc.addEquipment(this.equipmentForm.getRawValue());
    }

    req$.subscribe({
      next: () => {
        // success message (could probably centralize this)
        this.equipmentMsg.set(id ? 'Equipment updated.' : 'Equipment added.');

        this.resetEquipmentForm();
        this.loadEquipment(); // reload list after save
      },
      error: (err) => {
        // not super robust but works for now
        this.equipmentErr.set(err?.error?.message || 'Unable to save equipment.');
      }
    });
  }

  protected editEquipment(item: EquipmentItem) {
    this.editingEquipId.set(item.id);

    // manually mapping fields... a bit repetitive but clearer imo
    this.equipmentForm.setValue({
      name: item.name,
      category: item.category,
      serialNumber: item.serialNumber,
      conditionStatus: item.conditionStatus,
      quantity: item.quantity
    });
  }

  protected deleteEquipment(item: EquipmentItem) {

    this.equipmentMsg.set('');
    this.equipmentErr.set('');

    this.dashboardSvc.deleteEquipment(item.id).subscribe({
      next: () => {

        // if currently editing this, reset form
        if (this.editingEquipId() === item.id) {
          this.resetEquipmentForm();
        }

        this.equipmentMsg.set('Equipment deleted.');
        this.loadEquipment();
      },
      error: (e) => {
        this.equipmentErr.set(e?.error?.message || 'Unable to delete equipment.');
      }
    });
  }

  protected cancelEquipmentEdit() {
    this.resetEquipmentForm();
  }

  // ---------------- USERS ----------------

  protected saveUser() {

    if (this.userForm.invalid) {
      this.userForm.markAllAsTouched();
      return;
    }

    this.userMsg.set('');
    this.userErr.set('');

    const id = this.editingUsrId();

    let req$ = id
      ? this.dashboardSvc.updateUser(id, this.userForm.getRawValue())
      : this.dashboardSvc.addUser(this.userForm.getRawValue());

    req$.subscribe({
      next: () => {
        this.userMsg.set(id ? 'User updated.' : 'User added.');

        this.resetUserForm();
        this.loadUsers();
      },
      error: (err) => {
        this.userErr.set(err?.error?.message || 'Unable to save user.');
      }
    });
  }

  protected editUser(user: ManagedUser) {

    this.editingUsrId.set(user.id);

    // resetting password intentionally blank
    this.userForm.setValue({
      name: user.name,
      email: user.email,
      username: user.username,
      role: user.role,
      password: ''
    });

    // removing validators for password while editing
    this.userForm.controls.password.clearValidators();
    this.userForm.controls.password.updateValueAndValidity();

    // TODO: maybe handle optional password update separately
  }

  protected deleteUser(user: ManagedUser) {

    this.userMsg.set('');
    this.userErr.set('');

    this.dashboardSvc.deleteUser(user.id).subscribe({
      next: () => {

        if (this.editingUsrId() === user.id) {
          this.resetUserForm();
        }

        this.userMsg.set('User deleted.');
        this.loadUsers();
      },
      error: (err) => {
        this.userErr.set(err?.error?.message || 'Unable to delete user.');
      }
    });
  }

  protected cancelUserEdit() {
    this.resetUserForm();
  }

  // ---------------- LOADERS ----------------

  private loadEquipment() {

    this.dashboardSvc.getEquipment().subscribe({
      next: (items) => {
        // just setting directly, no transformation for now
        this.equipmentList.set(items);
      },
      error: (err) => {
        this.equipmentErr.set(err?.error?.message || 'Unable to load equipment.');
      }
    });
  }

  private loadUsers() {

    this.dashboardSvc.getUsers().subscribe({
      next: (users) => {
        this.usersList.set(users);
      },
      error: (err) => {
        this.userErr.set(err?.error?.message || 'Unable to load users.');
      }
    });
  }

  // ---------------- RESET HELPERS ----------------

  private resetEquipmentForm() {

    this.editingEquipId.set(null);

    // resetting manually instead of just reset() (felt safer at the time)
    this.equipmentForm.reset({
      name: '',
      category: '',
      serialNumber: '',
      conditionStatus: 'Good',
      quantity: 1
    });
  }

  private resetUserForm() {

    this.editingUsrId.set(null);

    this.userForm.reset({
      name: '',
      email: '',
      username: '',
      role: 'user',
      password: ''
    });

    // re-adding password validation after edit
    this.userForm.controls.password.setValidators(Validators.required);
    this.userForm.controls.password.updateValueAndValidity();
  }
}