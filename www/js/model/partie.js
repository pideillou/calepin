// Catalogue des jeux et règles communes à toutes les parties.
import { totauxYams, grilleComplete } from './yams.js';

export const FAMILLES = ['Jeux de cartes', 'Jeux de dés', 'Jeux de plateau', 'Plein air', 'Autre jeu'];

export const JEUX = [
  { id: 'tarot', nom: 'Tarot', famille: 'Jeux de cartes', joueurs: [3, 5], saisie: 'tarot', plusBasGagne: false, cible: null,
    regle: "L'app calcule chaque donne à partir du contrat, des bouts et des points du preneur. Le plus grand total gagne." },
  { id: 'belote', nom: 'Belote', famille: 'Jeux de cartes', equipes: true, joueurs: [2, 2], saisie: 'belote', plusBasGagne: false,
    cible: 1000, cibles: [501, 1000, 2000],
    regle: 'Une donne vaut 162 points, 252 en cas de capot. Le preneur doit faire plus que la défense, sinon il est dedans.' },
  { id: 'coinche', nom: 'Coinche', famille: 'Jeux de cartes', equipes: true, joueurs: [2, 2], saisie: 'libre', plusBasGagne: false,
    cible: 2000, cibles: [1000, 2000, 3000],
    regle: "Saisissez les points marqués par chaque équipe à chaque donne, annonces comprises." },
  { id: 'skyjo', nom: 'Skyjo', famille: 'Jeux de cartes', joueurs: [2, 8], saisie: 'libre', plusBasGagne: true, cible: 100, negatifs: true,
    regle: "La partie s'arrête quand un joueur atteint 100 points. Le plus petit total gagne." },
  { id: 'uno', nom: 'Uno', famille: 'Jeux de cartes', joueurs: [2, 10], saisie: 'libre', plusBasGagne: false, cible: 500, cibles: [200, 500],
    regle: 'Le gagnant de la manche marque la valeur des cartes restées chez les autres. Les autres marquent 0.' },
  { id: 'rami', nom: 'Rami', famille: 'Jeux de cartes', joueurs: [2, 6], saisie: 'libre', plusBasGagne: true, cible: null, cibles: [null, 100, 200, 500],
    regle: 'Saisissez les points de pénalité de chacun. Le plus petit total gagne.' },
  { id: '6-qui-prend', nom: '6 qui prend', famille: 'Jeux de cartes', joueurs: [2, 10], saisie: 'libre', plusBasGagne: true, cible: 66,
    regle: "Saisissez les têtes de bœuf ramassées. Dès qu'un joueur atteint 66, la partie s'arrête et le plus petit total gagne." },
  { id: 'barbu', nom: 'Barbu', famille: 'Jeux de cartes', joueurs: [4, 4], saisie: 'libre', plusBasGagne: false, cible: null, negatifs: true,
    regle: 'Saisissez les points de chaque contrat, positifs ou négatifs. Le plus grand total gagne.' },
  { id: 'yams', nom: "Yam's", famille: 'Jeux de dés', joueurs: [1, 8], saisie: 'yams', plusBasGagne: false, cible: null,
    regle: 'Chacun remplit une case par tour. Bonus de 35 points si le haut atteint 63. La partie finit quand la grille est pleine.' },
  { id: 'scrabble', nom: 'Scrabble', famille: 'Jeux de plateau', joueurs: [2, 4], saisie: 'libre', plusBasGagne: false, cible: null, negatifs: true,
    regle: 'Saisissez les points de chaque tour. Le plus grand total gagne.' },
  { id: 'rummikub', nom: 'Rummikub', famille: 'Jeux de plateau', joueurs: [2, 4], saisie: 'libre', plusBasGagne: false, cible: null, negatifs: true,
    regle: 'Le gagnant de la manche marque le total des pénalités des autres, qui perdent leurs points. Le plus grand total gagne.' },
  { id: 'molkky', nom: 'Mölkky', famille: 'Plein air', joueurs: [2, 10], saisie: 'molkky', plusBasGagne: false, cible: 50, maxSaisie: 12,
    regle: 'Il faut atteindre 50 points pile. Au-delà, on retombe à 25. Trois lancers ratés de suite : éliminé.' },
  { id: 'petanque', nom: 'Pétanque', famille: 'Plein air', equipes: true, joueurs: [2, 2], saisie: 'libre', plusBasGagne: false, cible: 13, maxSaisie: 6,
    regle: "Saisissez les points de chaque mène pour l'équipe qui marque. Première équipe à 13 : gagné." },
  { id: 'libre', nom: 'Compteur libre', famille: 'Autre jeu', joueurs: [1, 12], saisie: 'libre', plusBasGagne: false, cible: null, negatifs: true,
    configurable: true, cibles: [null, 50, 100, 200, 500, 1000],
    regle: 'Pour tous les autres jeux. Choisissez si le plus grand ou le plus petit total gagne.' }
];

export const jeuParId = id => JEUX.find(j => j.id === id);

export function descriptionJoueurs(jeu) {
  if (jeu.equipes) return '2 équipes';
  const [min, max] = jeu.joueurs;
  if (jeu.id === 'libre') return 'Pour tous les autres jeux';
  if (min === max) return `${min} joueurs`;
  if (min === 1) return '1 joueur ou plus';
  return `${min} à ${max} joueurs`;
}

const nouvelId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

export function nouvellePartie(jeu, joueurs, options = {}) {
  return {
    id: nouvelId(),
    jeuId: jeu.id,
    joueurs: [...joueurs],
    plusBasGagne: options.plusBasGagne ?? jeu.plusBasGagne,
    cible: options.cible === undefined ? jeu.cible : options.cible,
    manches: [],
    grille: jeu.saisie === 'yams' ? joueurs.map(() => ({})) : null,
    debut: new Date().toISOString(),
    fin: null
  };
}

export function molkky(lancers) {
  let total = 0;
  let rates = 0;
  let elimine = false;
  for (const v of lancers) {
    if (elimine) break;
    if (typeof v !== 'number') continue;
    rates = v === 0 ? rates + 1 : 0;
    total += v;
    if (total > 50) total = 25;
    if (rates >= 3) elimine = true;
  }
  return { total, elimine };
}

export function totaux(partie) {
  const jeu = jeuParId(partie.jeuId);
  if (jeu.saisie === 'yams') return partie.grille.map(g => ({ total: totauxYams(g).total, elimine: false }));
  if (jeu.saisie === 'molkky') return partie.joueurs.map((_, i) => molkky(partie.manches.map(m => m.scores[i])));
  return partie.joueurs.map((_, i) => ({
    total: partie.manches.reduce((s, m) => s + (m.scores[i] || 0), 0),
    elimine: false
  }));
}

export function classement(partie) {
  const t = totaux(partie);
  const lignes = partie.joueurs.map((nom, i) => ({ index: i, nom, total: t[i].total, elimine: t[i].elimine }));
  lignes.sort((a, b) => {
    if (a.elimine !== b.elimine) return a.elimine ? 1 : -1;
    return partie.plusBasGagne ? a.total - b.total : b.total - a.total;
  });
  let rang = 0;
  lignes.forEach((l, k) => {
    if (k === 0 || l.total !== lignes[k - 1].total || l.elimine !== lignes[k - 1].elimine) rang = k + 1;
    l.rang = rang;
  });
  return lignes;
}

export function aCommence(partie) {
  if (partie.grille) return partie.grille.some(g => Object.keys(g).length > 0);
  return partie.manches.length > 0;
}

/** Joueurs (index) actuellement en tête, vide si la partie n'a pas commencé. */
export function enTete(partie) {
  if (!aCommence(partie)) return [];
  const c = classement(partie);
  return c.filter(l => l.rang === 1 && !l.elimine).map(l => l.index);
}

export function estFinie(partie) {
  const jeu = jeuParId(partie.jeuId);
  if (jeu.saisie === 'yams') return partie.grille.every(grilleComplete);
  const t = totaux(partie);
  if (jeu.saisie === 'molkky') {
    if (t.some(x => x.total === 50 && !x.elimine)) return true;
    const restants = t.filter(x => !x.elimine).length;
    return partie.joueurs.length > 1 && restants <= 1;
  }
  if (partie.cible === null || partie.cible === undefined) return false;
  return t.some(x => x.total >= partie.cible);
}

export function sousTitre(partie) {
  const jeu = jeuParId(partie.jeuId);
  if (jeu.saisie === 'yams') return 'Touchez une case pour la remplir.';
  const n = partie.manches.length;
  const manches = n === 0 ? 'Aucune manche jouée' : `${n} manche${n > 1 ? 's' : ''} jouée${n > 1 ? 's' : ''}`;
  let fin;
  if (jeu.saisie === 'molkky') fin = 'objectif : 50 pile';
  else if (partie.cible) fin = `fin à ${partie.cible} points`;
  else fin = partie.plusBasGagne ? 'le plus petit total gagne' : 'le plus grand total gagne';
  return `${manches} · ${fin}`;
}
