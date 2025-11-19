import { Component, OnInit } from '@angular/core';
import { Customer } from './models/customer';
import { CustomerService } from './services/customer.service';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss']
})
export class AppComponent implements OnInit {
  customers: Customer[] = [];
  editingCustomer: Customer | null = null;

  constructor(private customerService: CustomerService) {}

  ngOnInit(): void {
    this.fetchCustomers();
  }

  fetchCustomers() {
    this.customerService.getCustomers().subscribe({
      next: (data) => {
        // always sort by id ascending
        this.customers = data.slice().sort((a, b) => {
          const ai = Number(a.id);
          const bi = Number(b.id);
          return (isNaN(ai) ? 0 : ai) - (isNaN(bi) ? 0 : bi);
        });
      },
      error: (err) => console.error('Error fetching customers:', err)
    });
  }

  onEdit(customer: Customer) {
    this.editingCustomer = { ...customer };
    // scroll to top so user sees form (optional)
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  clearEditing() {
    this.editingCustomer = null;
  }

  currentYear() {
    return new Date().getFullYear();
  }
}
