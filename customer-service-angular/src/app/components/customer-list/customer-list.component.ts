import { Component, EventEmitter, Input, Output } from '@angular/core';
import { Customer } from '../../models/customer';
import { CustomerService } from '../../services/customer.service';

@Component({
  selector: 'app-customer-list',
  templateUrl: './customer-list.component.html',
  styleUrls: ['./customer-list.component.scss']
})
export class CustomerListComponent {
  @Input() customers: Customer[] = [];
  @Output() editCustomer = new EventEmitter<Customer>();
  @Output() deleted = new EventEmitter<void>();

  constructor(private customerService: CustomerService) {}

  onEdit(customer: Customer) {
    this.editCustomer.emit(customer);
  }

  async onDelete(id: number | string) {
    if (!confirm('Are you sure you want to delete this customer?')) return;
    this.customerService.deleteCustomer(id).subscribe({
      next: () => this.deleted.emit(),
      error: (err) => console.error('Error deleting customer:', err)
    });
  }
}
