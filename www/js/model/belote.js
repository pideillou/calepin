// Calcul d'une donne de Belote classique à deux équipes.
// Une donne vaut 162 points (152 de cartes + 10 de der), 252 en cas de capot.
// La belote-rebelote rapporte toujours 20 points à l'équipe qui l'annonce.

export const TOTAL_DONNE = 162;
export const CAPOT = 252;
export const BELOTE = 20;

/**
 * @param {object} d
 * @param {0|1} d.preneur équipe qui a pris
 * @param {number} d.points points de cartes faits par le preneur (0 à 162, dix de der compris)
 * @param {null|0|1} d.belote équipe qui a annoncé belote-rebelote
 * @param {null|0|1} d.capot équipe qui a fait tous les plis
 * @returns {{scores:number[], issue:'reussi'|'dedans'|'litige'|'capot'}}
 */
export function calculBelote(d) {
  const scores = [0, 0];
  const defense = 1 - d.preneur;
  let issue;

  if (d.capot === 0 || d.capot === 1) {
    scores[d.capot] = CAPOT;
    issue = 'capot';
  } else {
    const pointsPreneur = d.points;
    const pointsDefense = TOTAL_DONNE - d.points;
    const totalPreneur = pointsPreneur + (d.belote === d.preneur ? BELOTE : 0);
    const totalDefense = pointsDefense + (d.belote === defense ? BELOTE : 0);
    if (totalPreneur > totalDefense) {
      scores[d.preneur] = pointsPreneur;
      scores[defense] = pointsDefense;
      issue = 'reussi';
    } else if (totalPreneur === totalDefense) {
      // Variante retenue : en cas d'égalité, chaque équipe marque ses points.
      scores[d.preneur] = pointsPreneur;
      scores[defense] = pointsDefense;
      issue = 'litige';
    } else {
      scores[defense] = TOTAL_DONNE;
      issue = 'dedans';
    }
  }
  if (d.belote === 0 || d.belote === 1) scores[d.belote] += BELOTE;
  return { scores, issue };
}
