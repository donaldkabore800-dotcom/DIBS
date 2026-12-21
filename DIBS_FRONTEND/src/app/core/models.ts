export type UserRole = 'client' | 'admin';

export interface User {
  id: number;
  nom: string;
  prenom?: string;
  email: string;
  telephone?: string | null;
  role: UserRole;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface Tariff {
  id_tarif: number;
  id_service: number;
  libelle: string;
  description: string | null;
  prix: number | string;
  devise: string;
  actif?: number;
}

export interface Service {
  id_service: number;
  nom: string;
  description: string | null;
  image: string | null;
  actif?: number;
  tarifs?: Tariff[];
}

export interface Category {
  id_categorie: number;
  nom: string;
  description: string | null;
  actif?: number;
}

export interface Realisation {
  id_realisation: number;
  id_service: number;
  id_categorie: number;
  titre: string;
  description: string | null;
  image: string | null;
  date_realisation: string | null;
  publiee?: number;
  archivee?: number;
  categorie?: string;
}

export interface Demande {
  id_demande: number;
  description: string;
  statut: string;
  prix_applique: number | string;
  devise: string;
  date_creation: string;
  service: string;
  tarif: string;
  client_nom?: string;
  client_prenom?: string;
  client_email?: string;
  client_telephone?: string | null;
}

export interface ContactMessage {
  id_message: number;
  id_client: number | null;
  nom_expediteur: string;
  email: string;
  telephone?: string | null;
  sujet: string;
  statut: string;
  date_envoi: string;
  contenu?: string;
}

export interface HistoryEntry {
  id_historique: number;
  id_admin: number;
  admin_nom: string;
  entite: string;
  id_enregistrement: number;
  action: string;
  anciennes_valeurs: unknown;
  nouvelles_valeurs: unknown;
  date_action: string;
  adresse_ip: string | null;
}

export interface PageResult<T> {
  items: T[];
  page: number;
  limit: number;
}
