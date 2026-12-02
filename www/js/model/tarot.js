// Calcul d'une donne de Tarot (règles de la Fédération française de Tarot, sans le chelem).

export const CONTRATS = [
  { id: 'petite', nom: 'Petite', multiplicateur: 1 },
  { id: 'garde', nom: 'Garde', multiplicateur: 2 },
  { id: 'garde-sans', nom: 'Garde sans', multiplicateur: 4 },
  { id: 'garde-contre', nom: 'Garde contre', multiplicateur: 6 }
];

// Points à atteindre selon le nombre de bouts (0, 1, 2 ou 3).
export const SEUILS = [56, 51, 41, 36];

export const POIGNEES = [
  { id: 'aucune', nom: 'Aucune', points: 0 },
  { id: 'simple', nom: 'Simple', points: 20 },
  { id: 'double', nom: 'Double', points: 30 },
  { id: 'triple', nom: 'Triple', points: 40 }
];

export const PETIT_AU_BOUT = [
  { id: 'aucun', nom: 'Personne' },
  { id: 'attaque', nom: 'Le preneur' },
  { id: 'defense', nom: 'La défense' }
];

/**
 * @param {object} d
 * @param {number} d.nbJoueurs 3, 4 ou 5
 * @param {number} d.preneur index du preneur
 * @param {number|null} d.appele index du partenaire appelé (à 5), ou le preneur s'il s'appelle lui-même
 * @param {string} d.contrat id du contrat
 * @param {number} d.bouts 0 à 3
 * @param {number} d.points points réalisés par le preneur (0 à 91)
 * @param {string} d.petitAuBout 'aucun' | 'attaque' | 'defense'
 * @param {string} d.poignee id de la poignée
 */
export function calculTarot(d) {
  const contrat = CONTRATS.find(c => c.id === d.contrat);
  const m = contrat.multiplicateur;
  const seuil = SEUILS[d.bouts];
  const ecart = d.points - seuil;
  const reussi = ecart >= 0;
  const base = (25 + Math.abs(ecart)) * m;
  let petit = 0;
  if (d.petitAuBout === 'attaque') petit = 10 * m;
  if (d.petitAuBout === 'defense') petit = -10 * m;
  const poignee = POIGNEES.find(p => p.id === d.poignee).points;

  // Points gagnés par l'attaque face à chaque défenseur.
  const parDefenseur = (reussi ? base : -base) + petit + (reussi ? poignee : -poignee);

  const scores = new Array(d.nbJoueurs).fill(0);
  const avecPartenaire = d.nbJoueurs === 5 && d.appele !== null && d.appele !== d.preneur;
  for (let i = 0; i < d.nbJoueurs; i++) scores[i] = -parDefenseur;
  if (avecPartenaire) {
    scores[d.preneur] = 2 * parDefenseur;
    scores[d.appele] = parDefenseur;
  } else {
    scores[d.preneur] = (d.nbJoueurs - 1) * parDefenseur;
  }
  return { reussi, ecart, seuil, parDefenseur, scores };
}
