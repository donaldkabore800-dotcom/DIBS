import { DatePipe } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { ApiService } from '../core/api.service';
import { apiErrorMessage } from '../core/error-message';
import { ContactMessage, Demande, HistoryEntry, PageResult } from '../core/models';

type AdminTab = 'demandes' | 'messages' | 'catalogue' | 'historique';
type CatalogueResource = 'services' | 'tarifs' | 'categories' | 'realisations';
type CatalogueRow = Record<string, unknown>;

interface CatalogueField {
  key: string;
  label: string;
  type: 'text' | 'number' | 'textarea' | 'date' | 'checkbox';
  required?: boolean;
}

@Component({
  imports: [DatePipe, FormsModule],
  standalone: true,
  templateUrl: './admin.component.html',
  styleUrl: './admin.component.scss',
})
export class AdminComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly changeDetector = inject(ChangeDetectorRef);
  readonly tabs: { id: AdminTab; label: string }[] = [
    { id: 'demandes', label: 'Demandes' },
    { id: 'messages', label: 'Messages' },
    { id: 'catalogue', label: 'Catalogue' },
    { id: 'historique', label: 'Historique' },
  ];
  readonly resources: { id: CatalogueResource; label: string }[] = [
    { id: 'services', label: 'Services' },
    { id: 'tarifs', label: 'Tarifs' },
    { id: 'categories', label: 'Catégories' },
    { id: 'realisations', label: 'Réalisations' },
  ];
  readonly demandeStatuses = ['En attente', 'En cours de traitement', 'Acceptée', 'Refusée', 'Terminée'];
  readonly messageStatuses = ['Non lu', 'Lu', 'Traité'];
  readonly resourceFields: Record<CatalogueResource, CatalogueField[]> = {
    services: [
      { key: 'nom', label: 'Nom', type: 'text', required: true },
      { key: 'description', label: 'Description', type: 'textarea' },
      { key: 'image', label: 'URL de l’image', type: 'text' },
    ],
    tarifs: [
      { key: 'id_service', label: 'ID du service', type: 'number', required: true },
      { key: 'libelle', label: 'Libellé', type: 'text', required: true },
      { key: 'description', label: 'Description', type: 'textarea' },
      { key: 'prix', label: 'Prix', type: 'number', required: true },
      { key: 'devise', label: 'Devise (ex. EUR)', type: 'text', required: true },
    ],
    categories: [
      { key: 'nom', label: 'Nom', type: 'text', required: true },
      { key: 'description', label: 'Description', type: 'textarea' },
    ],
    realisations: [
      { key: 'id_service', label: 'ID du service', type: 'number', required: true },
      { key: 'id_categorie', label: 'ID de la catégorie', type: 'number', required: true },
      { key: 'titre', label: 'Titre', type: 'text', required: true },
      { key: 'description', label: 'Description', type: 'textarea' },
      { key: 'image', label: 'URL de l’image', type: 'text' },
      { key: 'date_realisation', label: 'Date de réalisation', type: 'date' },
      { key: 'publiee', label: 'Visible publiquement', type: 'checkbox' },
    ],
  };
  activeTab: AdminTab = 'demandes';
  resource: CatalogueResource = 'services';
  demandes: Demande[] = [];
  messages: ContactMessage[] = [];
  history: HistoryEntry[] = [];
  historyPage = 1;
  historyHasMore = false;
  historyEntityFilter = '';
  historyActionFilter = '';
  catalogueRows: CatalogueRow[] = [];
  cataloguePage = 1;
  catalogueHasMore = false;
  demandeStatusFilter = '';
  messageStatusFilter = '';
  detail: { kind: 'demande'; data: Demande } | { kind: 'message'; data: ContactMessage } | null = null;
  detailLoading = false;
  formData: Record<string, string | number | boolean | null> = {};
  editingId: number | null = null;
  loading = false;
  saving = false;
  error = '';
  success = '';
  private detailRequestId = 0;

  ngOnInit(): void {
    this.loadTab();
  }

  selectTab(tab: AdminTab): void {
    if (tab === this.activeTab) return;
    this.activeTab = tab;
    this.closeDetail();
    this.error = '';
    this.success = '';
    this.loadTab();
  }

  selectResource(resource: CatalogueResource): void {
    this.resource = resource;
    this.cataloguePage = 1;
    this.cancelEdit();
    this.loadCatalogue();
  }

  filterHistory(): void {
    this.historyPage = 1;
    this.loadHistory();
  }

  filterDemandes(): void {
    this.loadDemandes();
  }

  filterMessages(): void {
    this.loadMessages();
  }

  loadHistoryPage(page: number): void {
    if (page < 1) return;
    this.historyPage = page;
    this.loadHistory();
  }

  loadCataloguePage(page: number): void {
    if (page < 1) return;
    this.cataloguePage = page;
    this.loadCatalogue();
  }

  showDemandeDetails(demande: Demande): void {
    const requestId = ++this.detailRequestId;
    this.detail = null;
    this.detailLoading = true;
    this.error = '';
    this.api.adminDemande(demande.id_demande).subscribe({
      next: (data) => {
        if (requestId !== this.detailRequestId) return;
        this.detail = { kind: 'demande', data };
        this.detailLoading = false;
        this.changeDetector.markForCheck();
      },
      error: (error: unknown) => {
        if (requestId !== this.detailRequestId) return;
        this.error = apiErrorMessage(error, 'Impossible de charger le détail de la demande.');
        this.detailLoading = false;
        this.changeDetector.markForCheck();
      },
    });
  }

  showMessageDetails(message: ContactMessage): void {
    const requestId = ++this.detailRequestId;
    this.detail = null;
    this.detailLoading = true;
    this.error = '';
    this.api.adminMessage(message.id_message).subscribe({
      next: (data) => {
        if (requestId !== this.detailRequestId) return;
        this.detail = { kind: 'message', data };
        this.detailLoading = false;
        this.changeDetector.markForCheck();
      },
      error: (error: unknown) => {
        if (requestId !== this.detailRequestId) return;
        this.error = apiErrorMessage(error, 'Impossible de charger le détail du message.');
        this.detailLoading = false;
        this.changeDetector.markForCheck();
      },
    });
  }

  closeDetail(): void {
    this.detailRequestId += 1;
    this.detail = null;
    this.detailLoading = false;
  }

  changeDemandeStatus(demande: Demande, event: Event): void {
    const status = (event.target as HTMLSelectElement).value;
    this.api.updateDemandeStatus(demande.id_demande, status).subscribe({
      next: () => {
        demande.statut = status;
        if (this.demandeStatusFilter && this.demandeStatusFilter !== status) {
          this.demandes = this.demandes.filter((item) => item.id_demande !== demande.id_demande);
        }
        this.changeDetector.markForCheck();
      },
      error: (error: unknown) => {
        this.error = apiErrorMessage(error, 'Le statut de la demande n’a pas pu être modifié.');
        this.changeDetector.markForCheck();
        this.loadDemandes();
      },
    });
  }

  changeMessageStatus(message: ContactMessage, event: Event): void {
    const status = (event.target as HTMLSelectElement).value;
    this.api.updateMessageStatus(message.id_message, status).subscribe({
      next: () => {
        message.statut = status;
        if (this.messageStatusFilter && this.messageStatusFilter !== status) {
          this.messages = this.messages.filter((item) => item.id_message !== message.id_message);
        }
        this.changeDetector.markForCheck();
      },
      error: (error: unknown) => {
        this.error = apiErrorMessage(error, 'Le statut du message n’a pas pu être modifié.');
        this.changeDetector.markForCheck();
        this.loadMessages();
      },
    });
  }

  startCreate(): void {
    this.editingId = null;
    this.formData = this.emptyFormData();
    this.success = '';
    this.error = '';
  }

  startEdit(row: CatalogueRow): void {
    this.editingId = this.rowId(row);
    this.formData = {};
    for (const field of this.resourceFields[this.resource]) {
      const value = row[field.key];
      this.formData[field.key] = value === undefined ? null : this.formValue(field, value);
    }
    this.error = '';
    this.success = '';
  }

  cancelEdit(): void {
    this.editingId = null;
    this.formData = {};
  }

  saveCatalogue(form: NgForm): void {
    if (form.invalid || this.saving) {
      form.control.markAllAsTouched();
      return;
    }
    const payload = { ...this.formData };
    for (const field of this.resourceFields[this.resource]) {
      if (field.type === 'checkbox') payload[field.key] = Boolean(payload[field.key]);
      if (field.type === 'number' && payload[field.key] !== null && payload[field.key] !== '') {
        payload[field.key] = Number(payload[field.key]);
      }
    }
    this.saving = true;
    this.error = '';
    const request = this.editingId === null
      ? this.api.createCatalogueItem(this.resource, payload)
      : this.api.updateCatalogueItem(this.resource, this.editingId, payload);
    request.subscribe({
      next: () => {
        this.success = this.editingId === null ? 'Élément créé.' : 'Modifications enregistrées.';
        this.saving = false;
        this.changeDetector.markForCheck();
        this.cancelEdit();
        this.loadCatalogue(false);
      },
      error: (error: unknown) => {
        this.error = apiErrorMessage(error, 'L’enregistrement a échoué.');
        this.saving = false;
        this.changeDetector.markForCheck();
      },
    });
  }

  toggleArchived(row: CatalogueRow): void {
    const archived = this.isArchived(row);
    const id = this.rowId(row);
    this.api.setCatalogueArchived(this.resource, id, !archived).subscribe({
      next: () => {
        this.success = archived ? 'Élément restauré.' : 'Élément archivé.';
        this.error = '';
        this.changeDetector.markForCheck();
        this.loadCatalogue(false);
      },
      error: (error: unknown) => {
        this.error = apiErrorMessage(error, 'Impossible de modifier l’archivage.');
        this.changeDetector.markForCheck();
      },
    });
  }

  itemName(row: CatalogueRow): string {
    const keys = ['nom', 'libelle', 'titre'];
    const value = keys.map((key) => row[key]).find((candidate) => typeof candidate === 'string');
    return typeof value === 'string' ? value : `Élément #${this.rowId(row)}`;
  }

  isArchived(row: CatalogueRow): boolean {
    return this.resource === 'realisations'
      ? Number(row['archivee']) === 1
      : Number(row['actif']) === 0;
  }

  rowId(row: CatalogueRow): number {
    const idField: Record<CatalogueResource, string> = {
      services: 'id_service',
      tarifs: 'id_tarif',
      categories: 'id_categorie',
      realisations: 'id_realisation',
    };
    return Number(row[idField[this.resource]]);
  }

  historyValues(value: unknown): string {
    if (typeof value === 'string') return value;
    return value == null ? '—' : JSON.stringify(value);
  }

  private loadTab(): void {
    this.loading = true;
    if (this.activeTab === 'demandes') this.loadDemandes();
    if (this.activeTab === 'messages') this.loadMessages();
    if (this.activeTab === 'catalogue') this.loadCatalogue();
    if (this.activeTab === 'historique') this.loadHistory();
  }

  private loadDemandes(): void {
    this.loading = true;
    this.api.adminDemandes(this.demandeStatusFilter || undefined).subscribe({
      next: (rows) => {
        this.demandes = rows;
        this.loading = false;
        this.changeDetector.markForCheck();
      },
      error: (error: unknown) => { this.setLoadError(error, 'Impossible de charger les demandes.'); },
    });
  }

  private loadMessages(): void {
    this.loading = true;
    this.api.adminMessages(this.messageStatusFilter || undefined).subscribe({
      next: (rows) => {
        this.messages = rows;
        this.loading = false;
        this.changeDetector.markForCheck();
      },
      error: (error: unknown) => { this.setLoadError(error, 'Impossible de charger les messages.'); },
    });
  }

  private loadHistory(): void {
    this.loading = true;
    this.api.adminHistory(this.historyPage, 50, {
      entite: this.historyEntityFilter.trim() || undefined,
      action: this.historyActionFilter || undefined,
    }).subscribe({
      next: (result) => {
        this.history = result.items;
        this.historyHasMore = result.items.length === result.limit;
        this.loading = false;
        this.changeDetector.markForCheck();
      },
      error: (error: unknown) => { this.setLoadError(error, 'Impossible de charger l’historique.'); },
    });
  }

  private loadCatalogue(showLoading = true): void {
    if (showLoading) this.loading = true;
    this.api.adminCatalogue<CatalogueRow>(this.resource, this.cataloguePage).subscribe({
      next: (result: PageResult<CatalogueRow>) => {
        this.catalogueRows = result.items;
        this.catalogueHasMore = result.items.length === result.limit;
        this.loading = false;
        this.changeDetector.markForCheck();
      },
      error: (error: unknown) => { this.setLoadError(error, 'Impossible de charger le catalogue.'); },
    });
  }

  private setLoadError(error: unknown, fallback: string): void {
    this.error = apiErrorMessage(error, fallback);
    this.loading = false;
    this.changeDetector.markForCheck();
  }

  private emptyFormData(): Record<string, string | number | boolean | null> {
    const data: Record<string, string | number | boolean | null> = {};
    for (const field of this.resourceFields[this.resource]) {
      data[field.key] = field.type === 'checkbox' ? true : '';
    }
    return data;
  }

  private formValue(field: CatalogueField, value: unknown): string | number | boolean | null {
    if (field.type === 'checkbox') return Boolean(value);
    if (field.type === 'date' && typeof value === 'string') return value.slice(0, 10);
    if (value === null || typeof value === 'string' || typeof value === 'number') return value;
    return '';
  }
}
