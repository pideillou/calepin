// Sauvegarde locale : tout reste sur le téléphone, rien n'est envoyé sur internet.
const CLE = 'calepin.v1';
const MAX_HISTORIQUE = 200;

const vide = () => ({
  reglages: { taille: 'normale', contraste: false },
  enCours: null,
  historique: []
});

export function charger() {
  try {
    const brut = localStorage.getItem(CLE);
    if (!brut) return vide();
    const donnees = JSON.parse(brut);
    return { ...vide(), ...donnees, reglages: { ...vide().reglages, ...(donnees.reglages || {}) } };
  } catch {
    return vide();
  }
}

export function sauver(etat) {
  try {
    etat.historique = etat.historique.slice(0, MAX_HISTORIQUE);
    localStorage.setItem(CLE, JSON.stringify(etat));
    return true;
  } catch {
    return false;
  }
}
