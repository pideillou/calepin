// Grille de Yam's : 13 cases, bonus de 35 points si le haut atteint 63.

export const CASES = [
  { id: 'as', nom: 'As', type: 'haut', face: 1 },
  { id: 'deux', nom: 'Deux', type: 'haut', face: 2 },
  { id: 'trois', nom: 'Trois', type: 'haut', face: 3 },
  { id: 'quatre', nom: 'Quatre', type: 'haut', face: 4 },
  { id: 'cinq', nom: 'Cinq', type: 'haut', face: 5 },
  { id: 'six', nom: 'Six', type: 'haut', face: 6 },
  { id: 'brelan', nom: 'Brelan', type: 'somme' },
  { id: 'carre', nom: 'Carré', type: 'somme' },
  { id: 'full', nom: 'Full', type: 'fixe', valeur: 25 },
  { id: 'petite', nom: 'Petite suite', type: 'fixe', valeur: 30 },
  { id: 'grande', nom: 'Grande suite', type: 'fixe', valeur: 40 },
  { id: 'yams', nom: "Yam's", type: 'fixe', valeur: 50 },
  { id: 'chance', nom: 'Chance', type: 'somme' }
];

export const SEUIL_BONUS = 63;
export const BONUS = 35;
export const SOMME_MIN = 5;
export const SOMME_MAX = 30;

export const caseParId = id => CASES.find(c => c.id === id);

export function totauxYams(grille) {
  let haut = 0;
  let bas = 0;
  for (const c of CASES) {
    const v = grille[c.id];
    if (typeof v !== 'number') continue;
    if (c.type === 'haut') haut += v;
    else bas += v;
  }
  const bonus = haut >= SEUIL_BONUS ? BONUS : 0;
  return { haut, bonus, bas, total: haut + bonus + bas };
}

export const grilleComplete = grille => CASES.every(c => typeof grille[c.id] === 'number');

export function valeurValide(caseId, valeur) {
  const c = caseParId(caseId);
  if (!Number.isInteger(valeur) || valeur < 0) return false;
  if (c.type === 'haut') return valeur % c.face === 0 && valeur <= 5 * c.face;
  if (c.type === 'fixe') return valeur === 0 || valeur === c.valeur;
  return valeur === 0 || (valeur >= SOMME_MIN && valeur <= SOMME_MAX);
}
