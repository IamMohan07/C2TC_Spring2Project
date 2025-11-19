import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../environments/environment';
import { Observable } from 'rxjs';

import { Customer } from '../models/customer';

@Injectable({ providedIn: 'root' })
export class CustomerService {
  private baseUrl = environment.apiUrl;

  constructor(private http: HttpClient) {}

  getCustomers(): Observable<Customer[]> {
    return this.http.get<Customer[]>(this.baseUrl);
  }

  addCustomer(customer: Customer) {
    return this.http.post(this.baseUrl, customer);
  }

  updateCustomer(id: number | string, customer: Customer) {
    return this.http.put(`${this.baseUrl}/${id}`, customer);
  }

  deleteCustomer(id: number | string) {
    return this.http.delete(`${this.baseUrl}/${id}`);
  }
}
