-- À exécuter une seule fois pour autoriser plusieurs comptes administrateur.
ALTER TABLE administrateur
  DROP CHECK chk_admin_unique;
