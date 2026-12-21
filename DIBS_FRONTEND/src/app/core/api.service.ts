import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  AuthResponse,
  Category,
  ContactMessage,
  Demande,
  HistoryEntry,
  PageResult,
  Realisation,
  Service,
  User,
} from './models';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiBaseUrl;

  services(): Observable<Service[]> {
    return this.http.get<Service[]>(`${this.base}/services`);
  }

  categories(): Observable<Category[]> {
    return this.http.get<Category[]>(`${this.base}/categories`);
  }

  realisations(categoryId?: number): Observable<Realisation[]> {
    const params = categoryId ? new HttpParams().set('categorie', categoryId) : undefined;
    return this.http.get<Realisation[]>(`${this.base}/realisations`, { params });
  }

  sendMessage(data: {
    nom_expediteur: string;
    email: string;
    telephone: string | null;
    sujet: string;
    contenu: string;
  }): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${this.base}/messages`, data);
  }

  login(email: string, mot_de_passe: string, role: 'client' | 'admin'): Observable<AuthResponse> {
    const path = role === 'admin' ? '/auth/admin/login' : '/auth/login';
    return this.http.post<AuthResponse>(`${this.base}${path}`, { email, mot_de_passe });
  }

  loginWithGoogle(idToken: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.base}/auth/google`, { id_token: idToken });
  }

  register(data: {
    nom: string;
    prenom: string;
    email: string;
    telephone: string | null;
    mot_de_passe: string;
  }): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.base}/auth/register`, data);
  }

  profile(): Observable<User> {
    return this.http.get<User>(`${this.base}/auth/me`);
  }

  myDemandes(): Observable<Demande[]> {
    return this.http.get<Demande[]>(`${this.base}/demandes/mes-demandes`);
  }

  createDemande(data: {
    id_service: number;
    id_tarif: number;
    description: string;
  }): Observable<{ id_demande: number; statut: string }> {
    return this.http.post<{ id_demande: number; statut: string }>(
      `${this.base}/demandes`,
      data
    );
  }

  adminDemandes(statut?: string): Observable<Demande[]> {
    const params = statut ? new HttpParams().set('statut', statut) : undefined;
    return this.http.get<Demande[]>(`${this.base}/admin/demandes`, { params });
  }

  adminDemande(id: number): Observable<Demande> {
    return this.http.get<Demande>(`${this.base}/admin/demandes/${id}`);
  }

  updateDemandeStatus(id: number, statut: string): Observable<unknown> {
    return this.http.patch(`${this.base}/admin/demandes/${id}/statut`, { statut });
  }

  adminMessages(statut?: string): Observable<ContactMessage[]> {
    const params = statut ? new HttpParams().set('statut', statut) : undefined;
    return this.http.get<ContactMessage[]>(`${this.base}/admin/messages`, { params });
  }

  adminMessage(id: number): Observable<ContactMessage> {
    return this.http.get<ContactMessage>(`${this.base}/admin/messages/${id}`);
  }

  updateMessageStatus(id: number, statut: string): Observable<unknown> {
    return this.http.patch(`${this.base}/admin/messages/${id}/statut`, { statut });
  }

  adminHistory(
    page = 1,
    limit = 50,
    filters: { entite?: string; action?: string } = {}
  ): Observable<PageResult<HistoryEntry>> {
    let params = new HttpParams().set('page', page).set('limit', limit);
    if (filters.entite) params = params.set('entite', filters.entite);
    if (filters.action) params = params.set('action', filters.action);
    return this.http.get<PageResult<HistoryEntry>>(`${this.base}/admin/historique`, { params });
  }

  adminCatalogue<T>(resource: string, page = 1, limit = 50): Observable<PageResult<T>> {
    const params = new HttpParams().set('page', page).set('limit', limit);
    return this.http.get<PageResult<T>>(`${this.base}/admin/catalogue/${resource}`, { params });
  }

  createCatalogueItem<T>(resource: string, data: unknown): Observable<T> {
    return this.http.post<T>(`${this.base}/admin/catalogue/${resource}`, data);
  }

  updateCatalogueItem<T>(resource: string, id: number, data: unknown): Observable<T> {
    return this.http.patch<T>(`${this.base}/admin/catalogue/${resource}/${id}`, data);
  }

  setCatalogueArchived(resource: string, id: number, archived: boolean): Observable<unknown> {
    const action = archived ? 'archive' : 'restore';
    return this.http.patch(`${this.base}/admin/catalogue/${resource}/${id}/${action}`, {});
  }
}
