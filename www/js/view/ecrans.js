// Vues : chaque fonction renvoie le HTML d'un écran. Aucune logique de jeu ici.
import { JEUX, FAMILLES, jeuParId, descriptionJoueurs, totaux, classement, enTete, sousTitre, aCommence } from '../model/partie.js';
import { CONTRATS, POIGNEES, PETIT_AU_BOUT, calculTarot } from '../model/tarot.js';
import { calculBelote } from '../model/belote.js';
import { CASES, caseParId, totauxYams, SEUIL_BONUS, BONUS, SOMME_MIN, SOMME_MAX } from '../model/yams.js';

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const e = s => String(s).replace(/[&<>"']/g, c => ESC[c]);
export const fmt = n => (n < 0 ? '−' + Math.abs(n) : String(n));
const fmtSigne = n => (n > 0 ? '+' + n : fmt(n));

function attrs(data) {
  return Object.entries(data).map(([k, v]) => ` data-${k}="${e(v)}"`).join('');
}

export function bouton(label, action, { variante = 'secondaire', data = {}, desactive = false, classe = '' } = {}) {
  return `<button type="button" class="btn btn-${variante} ${classe}" data-action="${action}"${attrs(data)}${desactive ? ' disabled' : ''}>${e(label)}</button>`;
}

function entete(titre, retour) {
  const r = retour
    ? `<button type="button" class="retour" data-action="aller" data-route="${retour.route}">‹ ${e(retour.label)}</button>`
    : '';
  return `${r}<h1 tabindex="-1">${e(titre)}</h1>`;
}

function choix(titre, nom, options, valeur) {
  const items = options.map(o => {
    const actif = o.valeur === valeur;
    return `<button type="button" class="puce${actif ? ' puce-active' : ''}" aria-pressed="${actif}" data-action="choix" data-nom="${nom}" data-valeur="${e(JSON.stringify(o.valeur))}">${e(o.label)}</button>`;
  }).join('');
  return `<fieldset class="groupe"><legend>${e(titre)}</legend><div class="puces">${items}</div></fieldset>`;
}

function compteur(nom, valeur, label) {
  return `<div class="compteur" role="group" aria-label="${e(label)}">
    <button type="button" class="carre" data-action="pas" data-nom="${nom}" data-pas="-10" aria-label="Moins 10">−10</button>
    <button type="button" class="carre" data-action="pas" data-nom="${nom}" data-pas="-1" aria-label="Moins 1">−1</button>
    <output class="valeur-compteur" aria-live="polite">${valeur}</output>
    <button type="button" class="carre" data-action="pas" data-nom="${nom}" data-pas="1" aria-label="Plus 1">+1</button>
    <button type="button" class="carre" data-action="pas" data-nom="${nom}" data-pas="10" aria-label="Plus 10">+10</button>
  </div>`;
}

// ---------- Accueil ----------
export function accueil(etat) {
  let enCours = '';
  if (etat.enCours) {
    const p = etat.enCours;
    const jeu = jeuParId(p.jeuId);
    const qui = jeu.equipes ? '2 équipes' : `${p.joueurs.length} joueur${p.joueurs.length > 1 ? 's' : ''}`;
    const ou = jeu.saisie === 'yams' ? 'grille en cours' : `manche ${p.manches.length + 1}`;
    enCours = `<section class="carte" aria-labelledby="titre-en-cours">
      <h2 id="titre-en-cours" class="petit">Partie en cours</h2>
      <p class="fort">${e(jeu.nom)} · ${qui} · ${ou}</p>
      ${bouton('Reprendre la partie', 'aller', { variante: 'principal', data: { route: '#/feuille' } })}
    </section>`;
  }
  return `${entete('Calepin')}
    <p>Bonjour ! Que voulez-vous faire ?</p>
    ${enCours}
    ${bouton('Nouvelle partie', 'aller', { variante: etat.enCours ? 'secondaire' : 'principal', data: { route: '#/jeux' } })}
    ${bouton('Historique des parties', 'aller', { data: { route: '#/historique' } })}
    ${bouton('Réglages et taille du texte', 'aller', { data: { route: '#/reglages' } })}`;
}

// ---------- Choix du jeu ----------
export function listeJeux(filtre = '') {
  const f = filtre.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const correspond = j => !f || j.nom.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').includes(f);
  const blocs = FAMILLES.map(fam => {
    const jeux = JEUX.filter(j => j.famille === fam && correspond(j));
    if (!jeux.length) return '';
    const lignes = jeux.map(j => `<li><button type="button" class="ligne" data-action="choisir-jeu" data-id="${j.id}">
        <span class="ligne-textes"><span class="ligne-nom">${e(j.nom)}</span><span class="ligne-detail">${e(descriptionJoueurs(j))}</span></span>
        <span class="chevron" aria-hidden="true">›</span></button></li>`).join('');
    return `<h2>${e(fam)}</h2><ul class="liste">${lignes}</ul>`;
  }).join('');
  return blocs || '<p>Aucun jeu ne correspond. Essayez le compteur libre.</p>';
}

export function jeux(filtre) {
  return `${entete('Choisir un jeu', { route: '#/', label: 'Retour' })}
    <label class="champ-label" for="recherche">Rechercher un jeu</label>
    <input class="champ" id="recherche" type="search" autocomplete="off" value="${e(filtre)}">
    <div id="liste-jeux">${listeJeux(filtre)}</div>`;
}

// ---------- Configuration ----------
export function configuration(jeu, cfg) {
  const [min, max] = jeu.joueurs;
  const libelle = jeu.equipes ? 'Équipe' : 'Joueur';
  const lignes = cfg.noms.map((nom, i) => `<div class="joueur">
      <label class="visuellement-cache" for="nom-${i}">${libelle} ${i + 1}</label>
      <input class="champ" id="nom-${i}" data-index="${i}" type="text" maxlength="20" autocomplete="off" value="${e(nom)}" placeholder="${libelle} ${i + 1}">
      ${cfg.noms.length > min ? `<button type="button" class="retirer" data-action="retirer-joueur" data-index="${i}" aria-label="Retirer ${e(nom || libelle + ' ' + (i + 1))}">Retirer</button>` : ''}
    </div>`).join('');
  let options = '';
  if (jeu.configurable) {
    options += choix('Qui gagne ?', 'plusBasGagne', [
      { valeur: false, label: 'Le plus grand total' },
      { valeur: true, label: 'Le plus petit total' }
    ], cfg.plusBasGagne);
  }
  if (jeu.cibles) {
    options += choix('Fin de partie', 'cible', jeu.cibles.map(c => ({ valeur: c, label: c === null ? 'Sans limite' : `À ${c} points` })), cfg.cible);
  }
  const titre = jeu.equipes ? 'Les équipes' : 'Qui joue ?';
  return `${entete(titre, { route: '#/jeux', label: 'Retour' })}
    <p class="petit">${e(jeu.nom)} · ${e(descriptionJoueurs(jeu))}</p>
    <p id="aide-noms" class="petit">Touchez un nom pour le modifier.</p>
    ${lignes}
    ${!jeu.equipes && cfg.noms.length < max ? bouton('+ Ajouter un joueur', 'ajouter-joueur') : ''}
    ${options}
    <section class="carte"><h2 class="fort">Rappel des règles</h2><p class="petit">${e(jeu.regle)}</p></section>
    ${bouton('Commencer la partie', 'commencer', { variante: 'principal' })}`;
}

// ---------- Feuille de score ----------
function ligneEnTete(partie) {
  const tete = enTete(partie);
  if (!tete.length) return '';
  const t = totaux(partie);
  const noms = tete.map(i => partie.joueurs[i]);
  const texte = noms.length > 1 ? `Égalité : ${noms.join(', ')}, avec ${fmt(t[tete[0]].total)} points` : `${noms[0]}, avec ${fmt(t[tete[0]].total)} points`;
  return `<p class="en-tete-ligne" aria-live="polite"><span class="badge">En tête</span> ${e(texte)}</p>`;
}

function tableauManches(partie, lectureSeule) {
  const tete = enTete(partie);
  const t = totaux(partie);
  const cls = i => (tete.includes(i) ? ' class="tete"' : '');
  const entetes = partie.joueurs.map((n, i) => `<th scope="col"${cls(i)}>${e(n)}</th>`).join('');
  const lignes = partie.manches.map((m, k) => {
    const num = lectureSeule
      ? `<th scope="row">${k + 1}</th>`
      : `<th scope="row"><button type="button" class="num-manche" data-action="corriger" data-index="${k}" aria-label="Corriger la manche ${k + 1}">${k + 1}</button></th>`;
    const cases = m.scores.map((v, i) => `<td${cls(i)}>${typeof v === 'number' ? fmt(v) : '·'}</td>`).join('');
    return `<tr>${num}${cases}</tr>`;
  }).join('');
  const tot = t.map((x, i) => `<td${cls(i)}>${fmt(x.total)}${x.elimine ? '<span class="mini">éliminé</span>' : ''}</td>`).join('');
  return `<div class="defile"><table class="tableau">
    <caption class="visuellement-cache">Scores par manche</caption>
    <thead><tr><th scope="col">N°</th>${entetes}</tr></thead>
    <tbody>${lignes}</tbody>
    <tfoot><tr class="total"><th scope="row">Total</th>${tot}</tr></tfoot>
  </table></div>`;
}

function tableauYams(partie, lectureSeule) {
  const tete = enTete(partie);
  const cls = i => (tete.includes(i) ? ' tete' : '');
  const entetes = partie.joueurs.map((n, i) => `<th scope="col" class="${cls(i)}">${e(n)}</th>`).join('');
  const ligneCase = c => {
    const cases = partie.grille.map((g, i) => {
      const v = g[c.id];
      const contenu = typeof v === 'number' ? (v === 0 ? '✕' : String(v)) : '';
      const label = `${partie.joueurs[i]}, ${c.nom}${typeof v === 'number' ? ', ' + (v === 0 ? 'barré' : v + ' points') : ', vide'}`;
      if (lectureSeule) return `<td class="${cls(i)}">${contenu}</td>`;
      return `<td class="${cls(i)}"><button type="button" class="case-yams" data-action="case-yams" data-joueur="${i}" data-case="${c.id}" aria-label="${e(label)}">${contenu}</button></td>`;
    }).join('');
    return `<tr><th scope="row">${e(c.nom)}</th>${cases}</tr>`;
  };
  const ligneCalc = (label, f, classe) => `<tr class="${classe}"><th scope="row">${e(label)}</th>${partie.grille.map((g, i) => `<td class="${cls(i)}">${f(totauxYams(g))}</td>`).join('')}</tr>`;
  const haut = CASES.filter(c => c.type === 'haut').map(ligneCase).join('');
  const bas = CASES.filter(c => c.type !== 'haut').map(ligneCase).join('');
  return `<div class="defile"><table class="tableau tableau-yams">
    <caption class="visuellement-cache">Grille de Yam's</caption>
    <thead><tr><th scope="col">Case</th>${entetes}</tr></thead>
    <tbody>${haut}
      ${ligneCalc('Sous-total', x => x.haut, 'sous')}
      ${ligneCalc(`Bonus (${SEUIL_BONUS}+)`, x => (x.bonus ? x.bonus : ''), 'sous')}
      ${bas}</tbody>
    <tfoot>${ligneCalc('Total', x => x.total, 'total')}</tfoot>
  </table></div>`;
}

export function feuille(partie) {
  const jeu = jeuParId(partie.jeuId);
  const yams = jeu.saisie === 'yams';
  const prochaine = partie.manches.length + 1;
  const actions = yams
    ? `<p class="petit">Bonus : ${BONUS} points si le haut atteint ${SEUIL_BONUS}. Full 25, petite suite 30, grande suite 40, Yam's 50.</p>`
    : `${bouton(`Saisir la manche ${prochaine}`, 'saisir', { variante: 'principal' })}
       ${partie.manches.length ? '<p class="petit">Touchez un numéro de manche pour la corriger.</p>' : ''}
       ${partie.manches.length ? bouton('Annuler la dernière manche', 'annuler-manche') : ''}`;
  return `${entete(jeu.nom, { route: '#/', label: 'Accueil' })}
    <p class="petit">${e(sousTitre(partie))}</p>
    ${yams ? tableauYams(partie, false) : tableauManches(partie, false)}
    ${ligneEnTete(partie)}
    ${actions}
    ${aCommence(partie) ? bouton('Terminer la partie', 'terminer') : ''}`;
}

// ---------- Saisie libre (pavé numérique) ----------
export function saisieLibre(partie, s) {
  const jeu = jeuParId(partie.jeuId);
  const t = totaux(partie);
  const titre = s.index === null ? `Manche ${partie.manches.length + 1}` : `Corriger la manche ${s.index + 1}`;
  const lignes = partie.joueurs.map((nom, i) => {
    if (s.elimines.includes(i)) {
      return `<div class="saisie saisie-off"><span>${e(nom)}</span><span class="petit">Éliminé</span></div>`;
    }
    const actif = i === s.actif;
    const v = s.valeurs[i];
    return `<button type="button" class="saisie${actif ? ' saisie-active' : ''}" data-action="joueur-actif" data-index="${i}" aria-pressed="${actif}">
      <span>${e(nom)}<span class="mini">Total ${fmt(t[i].total)}</span></span><span class="valeur">${v === '' ? '…' : e(v.replace('-', '−'))}</span></button>`;
  }).join('');
  const touches = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];
  const bas = jeu.negatifs ? ['±', '0', 'Effacer'] : ['Vider', '0', 'Effacer'];
  const pave = [...touches, ...bas].map(k => {
    const label = { '±': 'Changer le signe', Vider: 'Vider la case', Effacer: 'Effacer le dernier chiffre' }[k];
    return `<button type="button" class="touche${k.length > 1 ? ' touche-texte' : ''}" data-action="touche" data-touche="${k}"${label ? ` aria-label="${label}"` : ''}>${k === '±' ? '+/−' : k}</button>`;
  }).join('');
  const aide = jeu.maxSaisie ? `Points de la ${jeu.id === 'molkky' ? 'manche' : 'mène'} : 0 à ${jeu.maxSaisie}. ` : '';
  return `${entete(titre, { route: '#/feuille', label: 'Annuler' })}
    <p class="petit">${aide}Touchez un joueur puis tapez ses points. Une case vide compte 0.</p>
    <div class="saisies">${lignes}</div>
    <div class="pave" role="group" aria-label="Pavé numérique">${pave}</div>
    ${s.erreur ? `<p class="erreur" role="alert">${e(s.erreur)}</p>` : ''}
    ${bouton(s.index === null ? 'Valider la manche' : 'Enregistrer la correction', 'valider-libre', { variante: 'principal' })}`;
}

// ---------- Saisie Tarot ----------
export function saisieTarot(partie, d) {
  const n = partie.joueurs.length;
  const joueurs = partie.joueurs.map((nom, i) => ({ valeur: i, label: nom }));
  const r = calculTarot({ nbJoueurs: n, ...d });
  const titre = d.index === null ? `Tarot · manche ${partie.manches.length + 1}` : `Corriger la manche ${d.index + 1}`;
  const appel = n === 5 ? choix('Qui est appelé ?', 'appele', joueurs.map(j => (j.valeur === d.preneur ? { valeur: j.valeur, label: `${j.label} (seul)` } : j)), d.appele) : '';
  const detail = r.scores.map((s, i) => `${partie.joueurs[i]} ${fmtSigne(s)}`);
  return `${entete(titre, { route: '#/feuille', label: 'Annuler' })}
    ${choix('Qui a pris ?', 'preneur', joueurs, d.preneur)}
    ${appel}
    ${choix('Contrat', 'contrat', CONTRATS.map(c => ({ valeur: c.id, label: c.nom })), d.contrat)}
    ${choix('Nombre de bouts', 'bouts', [0, 1, 2, 3].map(b => ({ valeur: b, label: String(b) })), d.bouts)}
    <fieldset class="groupe"><legend>Points du preneur (sur 91)</legend>${compteur('points', d.points, 'Points du preneur')}
      <p class="petit">Il fallait ${r.seuil} points avec ${d.bouts} bout${d.bouts > 1 ? 's' : ''}. La défense a fait ${91 - d.points} points.</p></fieldset>
    ${choix('Petit au bout réussi par', 'petitAuBout', PETIT_AU_BOUT.map(p => ({ valeur: p.id, label: p.nom })), d.petitAuBout)}
    ${choix('Poignée', 'poignee', POIGNEES.map(p => ({ valeur: p.id, label: p.points ? `${p.nom} (${p.points})` : p.nom })), d.poignee)}
    <section class="resultat ${r.reussi ? 'resultat-ok' : 'resultat-ko'}" aria-live="polite">
      <h2 class="fort">${r.reussi ? `Contrat réussi de ${r.ecart} point${r.ecart > 1 ? 's' : ''}` : `Contrat chuté de ${-r.ecart} point${-r.ecart > 1 ? 's' : ''}`}</h2>
      <p>${e(detail.join(' · '))}</p>
    </section>
    ${bouton(d.index === null ? 'Valider la manche' : 'Enregistrer la correction', 'valider-tarot', { variante: 'principal' })}`;
}

// ---------- Saisie Belote ----------
export function saisieBelote(partie, d) {
  const equipes = partie.joueurs.map((nom, i) => ({ valeur: i, label: nom }));
  const r = calculBelote(d);
  const titre = d.index === null ? `Belote · donne ${partie.manches.length + 1}` : `Corriger la donne ${d.index + 1}`;
  const issue = {
    reussi: 'Contrat réussi',
    dedans: `${partie.joueurs[d.preneur]} est dedans`,
    litige: 'Litige : égalité, chaque équipe marque ses points',
    capot: `Capot pour ${partie.joueurs[d.capot]}`
  }[r.issue];
  return `${entete(titre, { route: '#/feuille', label: 'Annuler' })}
    ${choix('Qui a pris ?', 'preneur', equipes, d.preneur)}
    ${choix('Capot (tous les plis)', 'capot', [{ valeur: null, label: 'Non' }, ...equipes], d.capot)}
    ${d.capot === null ? `<fieldset class="groupe"><legend>Points du preneur (sur 162, sans la belote)</legend>${compteur('points', d.points, 'Points du preneur')}
      <p class="petit">${e(partie.joueurs[1 - d.preneur])} a fait ${162 - d.points} points.</p></fieldset>` : ''}
    ${choix('Belote-rebelote annoncée par', 'belote', [{ valeur: null, label: 'Personne' }, ...equipes], d.belote)}
    <section class="resultat ${r.issue === 'dedans' ? 'resultat-ko' : 'resultat-ok'}" aria-live="polite">
      <h2 class="fort">${e(issue)}</h2>
      <p>${e(partie.joueurs.map((nom, i) => `${nom} +${r.scores[i]}`).join(' · '))}</p>
    </section>
    ${bouton(d.index === null ? 'Valider la donne' : 'Enregistrer la correction', 'valider-belote', { variante: 'principal' })}`;
}

// ---------- Case de Yam's ----------
export function caseYams(partie, d) {
  const c = caseParId(d.caseId);
  const nom = partie.joueurs[d.joueur];
  const actuelle = partie.grille[d.joueur][c.id];
  let corps = '';
  if (c.type === 'haut') {
    const opts = [0, 1, 2, 3, 4, 5].map(k => `<button type="button" class="btn btn-secondaire" data-action="valeur-yams" data-valeur="${k * c.face}">${k} dé${k > 1 ? 's' : ''} · ${k * c.face} point${k * c.face > 1 ? 's' : ''}</button>`).join('');
    corps = `<p>Combien de dés montrent ${c.face} ?</p><div class="pile">${opts}</div>`;
  } else if (c.type === 'fixe') {
    corps = `<div class="pile">
      <button type="button" class="btn btn-principal" data-action="valeur-yams" data-valeur="${c.valeur}">Réussi : ${c.valeur} points</button>
      <button type="button" class="btn btn-secondaire" data-action="valeur-yams" data-valeur="0">Barré : 0 point</button></div>`;
  } else {
    const pave = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'Vider', '0', 'Effacer'].map(k => `<button type="button" class="touche${k.length > 1 ? ' touche-texte' : ''}" data-action="touche-yams" data-touche="${k}">${k}</button>`).join('');
    corps = `<p>Additionnez les 5 dés (de ${SOMME_MIN} à ${SOMME_MAX}).</p>
      <output class="grosse-valeur" aria-live="polite">${d.saisie === '' ? '…' : e(d.saisie)}</output>
      <div class="pave" role="group" aria-label="Pavé numérique">${pave}</div>
      ${d.erreur ? `<p class="erreur" role="alert">${e(d.erreur)}</p>` : ''}
      ${bouton('Valider', 'valider-somme-yams', { variante: 'principal' })}
      ${bouton('Barrer la case (0 point)', 'valeur-yams', { data: { valeur: 0 } })}`;
  }
  return `${entete(`${nom} · ${c.nom}`, { route: '#/feuille', label: 'Annuler' })}
    ${typeof actuelle === 'number' ? `<p class="petit">Valeur actuelle : ${actuelle === 0 ? 'barrée' : actuelle + ' points'}.</p>` : ''}
    ${corps}
    ${typeof actuelle === 'number' ? bouton('Vider cette case', 'vider-case-yams') : ''}`;
}

// ---------- Fin de partie ----------
export function fin(partie, { depuisHistorique = false } = {}) {
  const jeu = jeuParId(partie.jeuId);
  const c = classement(partie);
  const lignes = c.map(l => {
    const gagnant = l.rang === 1 && !l.elimine;
    return `<li class="podium${gagnant ? ' podium-premier' : ''}"><span class="rang" aria-hidden="true">${l.rang}</span>
      <span class="nom">${e(l.nom)}${gagnant ? ' <span class="mini">gagne !</span>' : ''}${l.elimine ? ' <span class="mini">éliminé</span>' : ''}</span>
      <span class="pts">${fmt(l.total)}</span><span class="visuellement-cache">${l.rang === 1 ? 'premier' : 'rang ' + l.rang}, ${fmt(l.total)} points</span></li>`;
  }).join('');
  const date = new Date(partie.fin || partie.debut).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  const nb = jeu.saisie === 'yams' ? 'grille' : `${partie.manches.length} manche${partie.manches.length > 1 ? 's' : ''}`;
  return `${entete(depuisHistorique ? jeu.nom : 'Partie terminée !', depuisHistorique ? { route: '#/historique', label: 'Historique' } : null)}
    <p class="petit">${e(jeu.nom)} · ${nb} · ${e(date)}</p>
    <ol class="classement">${lignes}</ol>
    ${bouton('Rejouer avec les mêmes joueurs', 'rejouer', { variante: 'principal', data: { id: partie.id } })}
    ${bouton('Voir la feuille de score', 'voir-feuille', { data: { id: partie.id } })}
    ${'share' in navigator ? bouton('Partager les scores', 'partager', { data: { id: partie.id } }) : ''}
    ${depuisHistorique ? bouton('Supprimer cette partie', 'supprimer-partie', { data: { id: partie.id }, classe: 'btn-danger' }) : bouton("Retour à l'accueil", 'aller', { data: { route: '#/' } })}`;
}

export function feuilleArchivee(partie) {
  const jeu = jeuParId(partie.jeuId);
  return `${entete(jeu.nom, { route: '#/archive', label: 'Résultat' })}
    <p class="petit">${e(sousTitre(partie))}</p>
    ${jeu.saisie === 'yams' ? tableauYams(partie, true) : tableauManches(partie, true)}`;
}

// ---------- Historique ----------
export function historique(liste) {
  if (!liste.length) {
    return `${entete('Historique', { route: '#/', label: 'Accueil' })}<p>Aucune partie terminée pour l'instant.</p>`;
  }
  const items = liste.map(p => {
    const jeu = jeuParId(p.jeuId);
    const c = classement(p);
    const gagnants = c.filter(l => l.rang === 1 && !l.elimine).map(l => l.nom).join(', ');
    const date = new Date(p.fin || p.debut).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
    const etat = p.interrompue ? 'Non terminée' : `Gagnant : ${gagnants}`;
    return `<li><button type="button" class="ligne" data-action="ouvrir-archive" data-id="${p.id}">
      <span class="ligne-textes"><span class="ligne-nom">${e(jeu.nom)} · ${e(date)}</span><span class="ligne-detail">${e(etat)}</span></span>
      <span class="chevron" aria-hidden="true">›</span></button></li>`;
  }).join('');
  return `${entete('Historique', { route: '#/', label: 'Accueil' })}<ul class="liste">${items}</ul>`;
}

// ---------- Réglages ----------
export function reglages(r, version) {
  return `${entete('Réglages', { route: '#/', label: 'Accueil' })}
    ${choix('Taille du texte', 'taille', [
      { valeur: 'normale', label: 'Normale' },
      { valeur: 'grande', label: 'Grande' },
      { valeur: 'tres-grande', label: 'Très grande' }
    ], r.taille)}
    ${choix('Contraste renforcé', 'contraste', [{ valeur: false, label: 'Non' }, { valeur: true, label: 'Oui' }], r.contraste)}
    <section class="carte"><h2 class="fort">À propos</h2>
      <p class="petit">Calepin, version ${e(version)}. L'app fonctionne sans connexion. Vos parties restent sur ce téléphone, rien n'est envoyé sur internet.</p></section>
    ${bouton('Mentions légales et confidentialité', 'aller', { data: { route: '#/mentions' } })}
    ${bouton("Effacer tout l'historique", 'vider-historique', { classe: 'btn-danger' })}`;
}

// ---------- Mentions légales ----------
const MENTIONS = [
  ['Éditeur', [
    "Calepin est édité par PIDEILLOU, un particulier, à titre non professionnel et gratuit. Comme la loi pour la confiance dans l'économie numérique (LCEN) le permet aux particuliers, l'éditeur a choisi de ne pas publier son identité : il l'a communiquée à son hébergeur.",
    'Contact : pideillou@gmail.com'
  ]],
  ['Hébergement', [
    "Le site de téléchargement et le fichier d'installation sont hébergés par GitHub, Inc., 88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, États-Unis."
  ]],
  ['Vos données', [
    "Calepin ne collecte aucune donnée. Les noms des joueurs, les scores, l'historique et les réglages sont enregistrés uniquement sur ce téléphone. Ils ne sont envoyés à personne, pas même à l'éditeur. Il n'y a ni compte, ni publicité, ni mesure d'audience.",
    "Pour effacer vos données, utilisez « Effacer tout l'historique » dans les réglages, ou désinstallez l'application.",
    'Pour toute question, écrivez à pideillou@gmail.com. Vous pouvez aussi adresser une réclamation à la CNIL (cnil.fr).'
  ]],
  ['Noms de jeux et marques', [
    'Calepin aide à compter les points. Il ne reproduit ni les règles complètes, ni le matériel, ni les visuels des jeux. Certains noms cités, comme Uno, Skyjo, Scrabble, Rummikub, 6 qui prend ou Mölkky, sont des marques qui appartiennent à leurs titulaires. Ils servent seulement à indiquer à quel jeu correspond chaque feuille de score. Calepin n\'est ni affilié à ces titulaires, ni approuvé par eux.'
  ]],
  ['Propriété intellectuelle et licences', [
    'Le nom, le logo, le design et le code de Calepin appartiennent à PIDEILLOU. Ils ne peuvent pas être reproduits sans son accord.',
    'Calepin utilise des éléments sous licence libre : les polices Atkinson Hyperlegible et Patrick Hand (licence SIL Open Font License 1.1) et Capacitor (licence MIT).'
  ]],
  ['Responsabilité', [
    "Calepin est gratuit et fourni tel quel. L'éditeur fait de son mieux pour que les calculs soient justes, mais il ne peut pas être tenu responsable d'une erreur de score ni d'une perte de données sur ce téléphone."
  ]]
];

export function mentions(version) {
  const sections = MENTIONS.map(([titre, paragraphes]) => `<section class="carte"><h2 class="fort">${e(titre)}</h2>
      ${paragraphes.map(p => `<p class="petit">${e(p)}</p>`).join('')}</section>`).join('');
  return `${entete('Mentions légales', { route: '#/reglages', label: 'Réglages' })}
    <p class="petit">Calepin, version ${e(version)}. Dernière mise à jour : 8 décembre 2026.</p>
    ${sections}`;
}
