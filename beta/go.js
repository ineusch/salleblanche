/* Ancienne adresse de la bêta : renvoi vers le jeu, sauf depuis une icône déjà installée. */
if (!(navigator.standalone || matchMedia("(display-mode: standalone)").matches)) location.replace("/");
