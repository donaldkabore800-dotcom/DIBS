-- À exécuter une seule fois pour activer la connexion Google des clients.
ALTER TABLE client
  ADD COLUMN google_sub VARCHAR(255) NULL,
  ADD UNIQUE KEY uq_client_google_sub (google_sub);
