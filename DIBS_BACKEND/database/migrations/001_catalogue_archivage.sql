-- À exécuter une seule fois après l’import de dibs_db.sql.
ALTER TABLE categorie
  ADD COLUMN actif TINYINT(1) NOT NULL DEFAULT 1;

ALTER TABLE realisation
  ADD COLUMN archivee TINYINT(1) NOT NULL DEFAULT 0;
