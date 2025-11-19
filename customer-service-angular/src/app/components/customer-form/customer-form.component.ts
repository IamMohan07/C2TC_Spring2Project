import { Component, EventEmitter, Input, OnChanges, OnInit, Output, SimpleChanges } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Customer } from '../../models/customer';
import { CustomerService } from '../../services/customer.service';
import { finalize } from 'rxjs/operators';

@Component({
  selector: 'app-customer-form',
  templateUrl: './customer-form.component.html',
  styleUrls: ['./customer-form.component.scss']
})
export class CustomerFormComponent implements OnInit, OnChanges {
  @Input() editingCustomer: Customer | null = null;
  @Output() saved = new EventEmitter<void>();
  @Output() cancelEdit = new EventEmitter<void>();

  customerForm!: FormGroup;
  loading = false;
  errorMessage = '';

  constructor(private fb: FormBuilder, private service: CustomerService) {}

  ngOnInit(): void {
    this.buildForm();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['editingCustomer'] && this.customerForm) {
      if (this.editingCustomer) {
        // patch values and keep id control disabled in the UI
        this.customerForm.patchValue({
          id: this.editingCustomer.id,
          name: this.editingCustomer.name,
          orderId: this.editingCustomer.orderId,
          phone: this.editingCustomer.phone,
          email: this.editingCustomer.email,
          address: this.editingCustomer.address,
          city: this.editingCustomer.city
        });
        this.customerForm.get('id')?.disable();
      } else {
        this.customerForm.reset();
        this.customerForm.get('id')?.enable();
      }
      this.errorMessage = '';
    }
  }

  private buildForm() {
    this.customerForm = this.fb.group({
      id: ['', [Validators.required]],
      name: ['', [Validators.required]],
      orderId: ['', [Validators.required]],
      phone: ['', [Validators.required]],
      email: ['', [Validators.required, Validators.email]],
      address: ['', [Validators.required]],
      city: ['', [Validators.required]]
    });
  }

submit() {
  // Clear previous message
  this.errorMessage = '';

  // If invalid, collect which controls are invalid and focus first invalid input
  if (this.customerForm.invalid) {
    this.customerForm.markAllAsTouched();

    // collect invalid controls and reasons
    const invalidControls: string[] = [];
    let firstInvalidControl: string | null = null;

    Object.keys(this.customerForm.controls).forEach((key) => {
      const control = this.customerForm.get(key);
      if (control && control.invalid) {
        // record the first invalid control name for focusing
        if (!firstInvalidControl) firstInvalidControl = key;

        // build a small human-friendly reason
        const reasons: string[] = [];
        if (control.errors?.['required']) reasons.push('required');
        if (control.errors?.['email']) reasons.push('must be a valid email');
        if (control.errors?.['minlength']) reasons.push(`min length ${control.errors['minlength'].requiredLength}`);
        if (control.errors?.['pattern']) reasons.push('invalid format');

        invalidControls.push(`${this.friendlyName(key)} (${reasons.join(', ') || 'invalid'})`);
      }
    });

    // Focus the first invalid input (uses querySelector by formControlName)
    if (firstInvalidControl) {
      // small timeout to ensure element exists/Angular updated
      setTimeout(() => {
        const el: HTMLElement | null = document.querySelector(`[formControlName="${firstInvalidControl}"]`);
        if (el && 'focus' in el) (el as HTMLElement).focus();
      }, 50);
    }

    // set an explicit error message listing the invalid controls
    this.errorMessage = 'Please fix: ' + invalidControls.join('; ');
    console.warn('Form invalid - fields:', invalidControls);
    return;
  }

  // If valid, proceed as before (add/update)
  const raw = this.customerForm.getRawValue();

  const payload: any = {
    name: (raw.name || '').toString().trim(),
    orderId: raw.orderId !== '' && raw.orderId !== null ? Number(raw.orderId) : raw.orderId,
    phone: (raw.phone || '').toString().trim(),
    email: (raw.email || '').toString().trim(),
    address: (raw.address || '').toString().trim(),
    city: (raw.city || '').toString().trim()
  };

  if (this.editingCustomer) {
    payload.id = this.editingCustomer.id;
  } else {
    if (raw.id !== '' && raw.id !== null) payload.id = Number(raw.id);
    else delete payload.id;
  }

  // Validation for numeric fields
  if (payload.orderId !== undefined && Number.isNaN(payload.orderId)) {
    this.errorMessage = 'Order ID must be a number.';
    return;
  }

  this.loading = true;
  this.errorMessage = '';

  if (this.editingCustomer) {
    const idToUpdate = this.editingCustomer.id;
    this.service.updateCustomer(idToUpdate, payload)
      .pipe(finalize(() => (this.loading = false)))
      .subscribe({
        next: (res) => {
          console.log('Update response:', res);
          this.saved.emit();
          this.customerForm.reset();
          this.customerForm.get('id')?.enable();
          this.cancelEdit.emit();
        },
        error: (err) => {
          console.error('Error updating customer:', err);
          this.errorMessage = this.extractErrorMessage(err) || 'Failed to update customer.';
        }
      });
  } else {
    console.log('Sending POST to add customer. URL:', this.service['baseUrl'], 'Payload:', payload);
    this.service.addCustomer(payload)
      .pipe(finalize(() => (this.loading = false)))
      .subscribe({
        next: (res) => {
          console.log('Add response:', res);
          this.saved.emit();
          this.customerForm.reset();
        },
        error: (err) => {
          console.error('Error adding customer:', err);
          this.errorMessage = this.extractErrorMessage(err) || 'Failed to add customer.';
        }
      });
  }
}

// helper: convert control name to friendly label
private friendlyName(key: string): string {
  const map: any = {
    id: 'Customer ID',
    name: 'Name',
    orderId: 'Order ID',
    phone: 'Phone',
    email: 'Email',
    address: 'Address',
    city: 'City'
  };
  return map[key] || key;
}


  onCancel() {
    this.customerForm.reset();
    this.customerForm.get('id')?.enable();
    this.cancelEdit.emit();
    this.errorMessage = '';
  }

  // helper to extract message from HttpErrorResponse-like object
  private extractErrorMessage(err: any): string | null {
    if (!err) return null;
    if (err.error && typeof err.error === 'string') return err.error;
    if (err.error && err.error.message) return err.error.message;
    if (err.message) return err.message;
    return null;
  }
}
