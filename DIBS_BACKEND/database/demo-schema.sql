CREATE TABLE IF NOT EXISTS administrateur (
  id_admin TINYINT UNSIGNED NOT NULL DEFAULT 1,
  nom VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL,
  mot_de_passe VARCHAR(255) NOT NULL,
  PRIMARY KEY (id_admin),
  UNIQUE KEY uq_administrateur_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS categorie (
  id_categorie INT NOT NULL AUTO_INCREMENT,
  nom VARCHAR(100) NOT NULL,
  description TEXT,
  actif TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (id_categorie),
  UNIQUE KEY uq_categorie_nom (nom)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS client (
  id_client INT NOT NULL AUTO_INCREMENT,
  nom VARCHAR(100) NOT NULL,
  prenom VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL,
  telephone VARCHAR(30) DEFAULT NULL,
  mot_de_passe VARCHAR(255) NOT NULL,
  date_creation DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actif TINYINT(1) NOT NULL DEFAULT 1,
  google_sub VARCHAR(255) DEFAULT NULL,
  PRIMARY KEY (id_client),
  UNIQUE KEY uq_client_email (email),
  UNIQUE KEY uq_client_google_sub (google_sub)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS demande (
  id_demande INT NOT NULL AUTO_INCREMENT,
  id_client INT NOT NULL,
  id_service INT NOT NULL,
  id_tarif INT NOT NULL,
  description TEXT NOT NULL,
  statut ENUM('En attente', 'En cours de traitement', 'Acceptée', 'Refusée', 'Terminée')
    NOT NULL DEFAULT 'En attente',
  prix_applique DECIMAL(12,2) NOT NULL,
  devise VARCHAR(3) NOT NULL DEFAULT 'XOF',
  date_creation DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  date_modification DATETIME DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id_demande),
  KEY idx_demande_client (id_client),
  KEY idx_demande_service (id_service),
  KEY idx_demande_tarif_service (id_tarif, id_service)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS historique_modification (
  id_historique BIGINT NOT NULL AUTO_INCREMENT,
  id_admin TINYINT UNSIGNED NOT NULL,
  entite VARCHAR(100) NOT NULL,
  id_enregistrement INT NOT NULL,
  action ENUM('CREATION', 'MODIFICATION', 'ARCHIVAGE', 'RESTAURATION') NOT NULL,
  anciennes_valeurs JSON DEFAULT NULL,
  nouvelles_valeurs JSON DEFAULT NULL,
  date_action DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  adresse_ip VARCHAR(45) DEFAULT NULL,
  PRIMARY KEY (id_historique),
  KEY idx_historique_admin (id_admin)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS message (
  id_message INT NOT NULL AUTO_INCREMENT,
  id_client INT DEFAULT NULL,
  nom_expediteur VARCHAR(150) NOT NULL,
  email VARCHAR(150) NOT NULL,
  telephone VARCHAR(30) DEFAULT NULL,
  sujet VARCHAR(200) NOT NULL,
  contenu TEXT NOT NULL,
  statut ENUM('Non lu', 'Lu', 'Traitée') NOT NULL DEFAULT 'Non lu',
  date_envoi DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id_message),
  KEY idx_message_client (id_client)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS realisation (
  id_realisation INT NOT NULL AUTO_INCREMENT,
  id_service INT NOT NULL,
  id_categorie INT NOT NULL,
  titre VARCHAR(150) NOT NULL,
  description TEXT,
  image VARCHAR(255) DEFAULT NULL,
  date_realisation DATE DEFAULT NULL,
  publiee TINYINT(1) NOT NULL DEFAULT 0,
  archivee TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (id_realisation),
  KEY idx_realisation_service (id_service),
  KEY idx_realisation_categorie (id_categorie)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS service (
  id_service INT NOT NULL AUTO_INCREMENT,
  nom VARCHAR(150) NOT NULL,
  description TEXT,
  image VARCHAR(255) DEFAULT NULL,
  actif TINYINT(1) NOT NULL DEFAULT 1,
  date_creation DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id_service)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS tarif (
  id_tarif INT NOT NULL AUTO_INCREMENT,
  id_service INT NOT NULL,
  libelle VARCHAR(150) NOT NULL,
  description TEXT,
  prix DECIMAL(12,2) NOT NULL,
  devise VARCHAR(3) NOT NULL DEFAULT 'XOF',
  actif TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (id_tarif),
  UNIQUE KEY uq_tarif_service (id_tarif, id_service),
  KEY idx_tarif_service (id_service)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
