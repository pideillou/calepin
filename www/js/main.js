// Contrôleur : routes, actions de l'utilisateur et sauvegarde.
import { charger, sauver } from './model/store.js';
import { jeuParId, nouvellePartie, totaux, classement, estFinie, aCommence } from './model/partie.js';
import { calculTarot } from './model/tarot.js';
import { calculBelote } from './model/belote.js';
import { valeurValide, caseParId, SOMME_MIN, SOMME_MAX } from './model/yams.js';
import * as V from './view/ecrans.js';

const VERSION = '1.0.1';
const etat = charger();
const app = document.getElementById('app');
const ui = { filtre: '', config: null, saisie: null, tarot: null, belote: null, yams: null, archiveId: null, finId: null, depuisFeuille: false };

const enregistrer = () => sauver(etat);
const trouverPartie = id => (etat.enCours && etat.enCours.id === id ? etat.enCours : etat.historique.find(p => p.id === id));

// ---------- Navigation ----------
function aller(route) {
  if (location.hash === route) afficher();
  else location.hash = route;
}
const rediriger = route => location.replace(route);

function retourFeuille() {
  if (ui.depuisFeuille) {
    ui.depuisFeuille = false;
    history.back();
  } else {
    rediriger('#/feuille');
  }
}

function versSaisie(route) {
  ui.depuisFeuille = true;
  location.hash = route;
}

function afficher({ garderPosition = false } = {}) {
  const route = location.hash || '#/';
  const p = etat.enCours;
  let html;
  switch (route) {
    case '#/':
      html = V.accueil(etat);
      break;
    case '#/jeux':
      html = V.jeux(ui.filtre);
      break;
    case '#/joueurs':
      if (!ui.config) return rediriger('#/jeux');
      html = V.configuration(jeuParId(ui.config.jeuId), ui.config);
      break;
    case '#/feuille':
      if (!p) return rediriger('#/');
      ui.depuisFeuille = false;
      html = V.feuille(p);
      break;
    case '#/saisie':
      if (!p || !ui.saisie) return rediriger(p ? '#/feuille' : '#/');
      html = V.saisieLibre(p, ui.saisie);
      break;
    case '#/tarot':
      if (!p || !ui.tarot) return rediriger(p ? '#/feuille' : '#/');
      html = V.saisieTarot(p, ui.tarot);
      break;
    case '#/belote':
      if (!p || !ui.belote) return rediriger(p ? '#/feuille' : '#/');
      html = V.saisieBelote(p, ui.belote);
      break;
    case '#/yams':
      if (!p || !ui.yams) return rediriger(p ? '#/feuille' : '#/');
      html = V.caseYams(p, ui.yams);
      break;
    case '#/fin': {
      const f = ui.finId && trouverPartie(ui.finId);
      if (!f) return rediriger('#/');
      html = V.fin(f);
      break;
    }
    case '#/historique':
      html = V.historique(etat.historique);
      break;
    case '#/archive': {
      const a = ui.archiveId && trouverPartie(ui.archiveId);
      if (!a) return rediriger('#/historique');
      html = V.fin(a, { depuisHistorique: true });
      break;
    }
    case '#/archive-feuille': {
      const a = ui.archiveId && trouverPartie(ui.archiveId);
      if (!a) return rediriger('#/historique');
      html = V.feuilleArchivee(a);
      break;
    }
    case '#/reglages':
      html = V.reglages(etat.reglages, VERSION);
      break;
    case '#/mentions':
      html = V.mentions(VERSION);
      break;
    default:
      return rediriger('#/');
  }

  // Mémoriser l'élément actif pour lui rendre le focus après un rafraîchissement.
  const actif = document.activeElement;
  const cle = garderPosition && actif && actif.dataset ? ['action', 'nom', 'valeur', 'index', 'pas', 'touche'].map(k => actif.dataset[k] ?? '').join('|') : null;
  const y = window.scrollY;

  app.innerHTML = html;

  if (garderPosition) {
    window.scrollTo(0, y);
    if (cle) {
      const cible = [...app.querySelectorAll('[data-action]')].find(el => ['action', 'nom', 'valeur', 'index', 'pas', 'touche'].map(k => el.dataset[k] ?? '').join('|') === cle);
      if (cible) cible.focus({ preventScroll: true });
    }
  } else {
    window.scrollTo(0, 0);
    const titre = app.querySelector('h1');
    if (titre) titre.focus({ preventScroll: true });
    document.title = titre ? `${titre.textContent} · Calepin` : 'Calepin';
  }
}

const rafraichir = () => afficher({ garderPosition: true });

// ---------- Réglages d'affichage ----------
function appliquerReglages() {
  document.documentElement.dataset.taille = etat.reglages.taille;
  document.documentElement.dataset.contraste = etat.reglages.contraste ? 'oui' : 'non';
}

// ---------- Boîte de confirmation ----------
function confirmer(message, oui = 'Oui') {
  const d = document.getElementById('dialogue');
  if (!d || typeof d.showModal !== 'function') return Promise.resolve(window.confirm(message));
  return new Promise(resoudre => {
    d.querySelector('#dialogue-texte').textContent = message;
    d.querySelector('[value="oui"]').textContent = oui;
    d.returnValue = '';
    d.addEventListener('close', () => resoudre(d.returnValue === 'oui'), { once: true });
    d.showModal();
  });
}

// ---------- Parties ----------
function archiver(partie, interrompue) {
  partie.fin = new Date().toISOString();
  if (interrompue) partie.interrompue = true;
  etat.historique.unshift(partie);
}

function terminerPartie() {
  const p = etat.enCours;
  archiver(p, false);
  etat.enCours = null;
  enregistrer();
  ui.finId = p.id;
  ui.depuisFeuille = false;
  rediriger('#/fin');
}

async function libererPartieEnCours() {
  const p = etat.enCours;
  if (!p) return true;
  if (!aCommence(p)) {
    etat.enCours = null;
    return true;
  }
  const ok = await confirmer(`Une partie de ${jeuParId(p.jeuId).nom} est en cours. Elle sera rangée dans l'historique. Continuer ?`, 'Continuer');
  if (!ok) return false;
  archiver(p, true);
  etat.enCours = null;
  return true;
}

async function demarrer(jeu, noms, options) {
  if (!(await libererPartieEnCours())) return;
  etat.enCours = nouvellePartie(jeu, noms, options);
  enregistrer();
  ui.config = null;
  aller('#/feuille');
}

function elimineesAvant(partie, index) {
  const jeu = jeuParId(partie.jeuId);
  if (jeu.saisie !== 'molkky') return [];
  const copie = { ...partie, manches: index === null ? partie.manches : partie.manches.slice(0, index) };
  return totaux(copie).map((t, i) => (t.elimine ? i : -1)).filter(i => i >= 0);
}

function ouvrirSaisie(index) {
  const p = etat.enCours;
  const jeu = jeuParId(p.jeuId);
  const m = index === null ? null : p.manches[index];
  if (jeu.saisie === 'tarot') {
    ui.tarot = m ? { ...m.detail, index } : { preneur: 0, appele: p.joueurs.length === 5 ? 0 : null, contrat: 'garde', bouts: 1, points: 51, petitAuBout: 'aucun', poignee: 'aucune', index: null };
    versSaisie('#/tarot');
  } else if (jeu.saisie === 'belote') {
    ui.belote = m ? { ...m.detail, index } : { preneur: 0, points: 82, belote: null, capot: null, index: null };
    versSaisie('#/belote');
  } else {
    const elimines = elimineesAvant(p, index);
    const valeurs = p.joueurs.map((_, i) => (m && typeof m.scores[i] === 'number' ? String(m.scores[i]) : ''));
    const actif = p.joueurs.findIndex((_, i) => !elimines.includes(i));
    ui.saisie = { index, valeurs, actif: Math.max(actif, 0), elimines, erreur: '' };
    versSaisie('#/saisie');
  }
}

function enregistrerManche(manche, index) {
  const p = etat.enCours;
  if (index === null) p.manches.push(manche);
  else p.manches[index] = manche;
  enregistrer();
  if (estFinie(p)) terminerPartie();
  else retourFeuille();
}

// ---------- Saisie au pavé ----------
function toucheLibre(k) {
  const s = ui.saisie;
  const jeu = jeuParId(etat.enCours.jeuId);
  let v = s.valeurs[s.actif];
  s.erreur = '';
  if (/^\d$/.test(k)) {
    const chiffres = v.replace('-', '');
    if (chiffres.length >= 5) return;
    v = chiffres === '0' ? v.replace('0', k) : v + k;
  } else if (k === '±' && jeu.negatifs) {
    v = v.startsWith('-') ? v.slice(1) : '-' + v;
  } else if (k === 'Vider') {
    v = '';
  } else if (k === 'Effacer') {
    v = v.slice(0, -1);
    if (v === '-') v = '';
  }
  s.valeurs[s.actif] = v;
  rafraichir();
}

function validerLibre() {
  const s = ui.saisie;
  const p = etat.enCours;
  const jeu = jeuParId(p.jeuId);
  const scores = s.valeurs.map((v, i) => {
    if (s.elimines.includes(i)) return null;
    const n = parseInt(v, 10);
    return Number.isNaN(n) ? 0 : n;
  });
  if (jeu.maxSaisie && scores.some(n => n !== null && (n < 0 || n > jeu.maxSaisie))) {
    s.erreur = `Chaque valeur doit être comprise entre 0 et ${jeu.maxSaisie}.`;
    return rafraichir();
  }
  const index = s.index;
  ui.saisie = null;
  enregistrerManche({ scores }, index);
}

// ---------- Yam's ----------
function poserValeurYams(valeur) {
  const p = etat.enCours;
  const d = ui.yams;
  if (!valeurValide(d.caseId, valeur)) {
    d.erreur = `Valeur impossible pour la case ${caseParId(d.caseId).nom}.`;
    return rafraichir();
  }
  p.grille[d.joueur][d.caseId] = valeur;
  enregistrer();
  ui.yams = null;
  if (estFinie(p)) terminerPartie();
  else retourFeuille();
}

function toucheYams(k) {
  const d = ui.yams;
  d.erreur = '';
  if (/^\d$/.test(k) && d.saisie.length < 2) d.saisie = d.saisie === '0' ? k : d.saisie + k;
  else if (k === 'Vider') d.saisie = '';
  else if (k === 'Effacer') d.saisie = d.saisie.slice(0, -1);
  rafraichir();
}

// ---------- Partage ----------
function partager(partie) {
  const jeu = jeuParId(partie.jeuId);
  const lignes = classement(partie).map(l => `${l.rang}. ${l.nom} : ${l.total}`);
  const texte = `Calepin · ${jeu.nom}\n${lignes.join('\n')}`;
  navigator.share({ title: `Scores de ${jeu.nom}`, text: texte }).catch(() => {});
}

// ---------- Choix (puces) ----------
function choisir(nom, valeur) {
  const route = location.hash;
  if (route === '#/joueurs') ui.config[nom] = valeur;
  else if (route === '#/tarot') {
    const t = ui.tarot;
    if (nom === 'preneur' && t.appele === t.preneur) t.appele = valeur;
    t[nom] = valeur;
  } else if (route === '#/belote') ui.belote[nom] = valeur;
  else if (route === '#/reglages') {
    etat.reglages[nom] = valeur;
    enregistrer();
    appliquerReglages();
  }
  rafraichir();
}

function pas(nom, delta) {
  const route = location.hash;
  const cible = route === '#/tarot' ? ui.tarot : ui.belote;
  const max = route === '#/tarot' ? 91 : 162;
  cible[nom] = Math.min(max, Math.max(0, cible[nom] + delta));
  rafraichir();
}

// ---------- Actions ----------
const actions = {
  aller: el => aller(el.dataset.route),
  'choisir-jeu': el => {
    const jeu = jeuParId(el.dataset.id);
    const noms = jeu.equipes ? ['Nous', 'Eux'] : Array.from({ length: Math.max(jeu.joueurs[0], Math.min(2, jeu.joueurs[1])) }, () => '');
    ui.config = { jeuId: jeu.id, noms, cible: jeu.cible, plusBasGagne: jeu.plusBasGagne };
    aller('#/joueurs');
  },
  'ajouter-joueur': () => {
    ui.config.noms.push('');
    rafraichir();
    const champs = app.querySelectorAll('input[data-index]');
    champs[champs.length - 1].focus();
  },
  'retirer-joueur': el => {
    ui.config.noms.splice(Number(el.dataset.index), 1);
    rafraichir();
  },
  commencer: () => {
    const jeu = jeuParId(ui.config.jeuId);
    const libelle = jeu.equipes ? 'Équipe' : 'Joueur';
    const noms = ui.config.noms.map((n, i) => n.trim() || `${libelle} ${i + 1}`);
    demarrer(jeu, noms, { cible: ui.config.cible, plusBasGagne: ui.config.plusBasGagne });
  },
  choix: el => choisir(el.dataset.nom, JSON.parse(el.dataset.valeur)),
  pas: el => pas(el.dataset.nom, Number(el.dataset.pas)),
  saisir: () => ouvrirSaisie(null),
  corriger: el => ouvrirSaisie(Number(el.dataset.index)),
  'annuler-manche': async () => {
    const n = etat.enCours.manches.length;
    if (await confirmer(`Supprimer la manche ${n} ?`, 'Supprimer')) {
      etat.enCours.manches.pop();
      enregistrer();
      afficher();
    }
  },
  terminer: async () => {
    if (await confirmer('Terminer la partie maintenant ? Le classement sera calculé avec les scores actuels.', 'Terminer')) terminerPartie();
  },
  'joueur-actif': el => {
    ui.saisie.actif = Number(el.dataset.index);
    rafraichir();
  },
  touche: el => toucheLibre(el.dataset.touche),
  'valider-libre': validerLibre,
  'valider-tarot': () => {
    const d = ui.tarot;
    const r = calculTarot({ nbJoueurs: etat.enCours.joueurs.length, ...d });
    const { index, ...detail } = d;
    ui.tarot = null;
    enregistrerManche({ scores: r.scores, detail }, index);
  },
  'valider-belote': () => {
    const d = ui.belote;
    const r = calculBelote(d);
    const { index, ...detail } = d;
    ui.belote = null;
    enregistrerManche({ scores: r.scores, detail }, index);
  },
  'case-yams': el => {
    ui.yams = { joueur: Number(el.dataset.joueur), caseId: el.dataset.case, saisie: '', erreur: '' };
    versSaisie('#/yams');
  },
  'valeur-yams': el => poserValeurYams(Number(el.dataset.valeur)),
  'touche-yams': el => toucheYams(el.dataset.touche),
  'valider-somme-yams': () => {
    const n = parseInt(ui.yams.saisie, 10);
    if (Number.isNaN(n) || n < SOMME_MIN || n > SOMME_MAX) {
      ui.yams.erreur = `Le total des dés doit être compris entre ${SOMME_MIN} et ${SOMME_MAX}.`;
      return rafraichir();
    }
    poserValeurYams(n);
  },
  'vider-case-yams': () => {
    delete etat.enCours.grille[ui.yams.joueur][ui.yams.caseId];
    enregistrer();
    ui.yams = null;
    retourFeuille();
  },
  rejouer: async el => {
    const ancienne = trouverPartie(el.dataset.id);
    const jeu = jeuParId(ancienne.jeuId);
    await demarrer(jeu, ancienne.joueurs, { cible: ancienne.cible, plusBasGagne: ancienne.plusBasGagne });
  },
  'voir-feuille': el => {
    ui.archiveId = el.dataset.id;
    aller('#/archive-feuille');
  },
  partager: el => partager(trouverPartie(el.dataset.id)),
  'ouvrir-archive': el => {
    ui.archiveId = el.dataset.id;
    aller('#/archive');
  },
  'supprimer-partie': async el => {
    if (await confirmer('Supprimer définitivement cette partie ?', 'Supprimer')) {
      etat.historique = etat.historique.filter(p => p.id !== el.dataset.id);
      enregistrer();
      rediriger('#/historique');
    }
  },
  'vider-historique': async () => {
    if (!etat.historique.length) return;
    if (await confirmer("Effacer toutes les parties de l'historique ? Cette action est définitive.", 'Tout effacer')) {
      etat.historique = [];
      enregistrer();
      rafraichir();
    }
  }
};

app.addEventListener('click', ev => {
  const el = ev.target.closest('[data-action]');
  if (!el || el.disabled) return;
  const action = actions[el.dataset.action];
  if (action) action(el);
});

app.addEventListener('input', ev => {
  const el = ev.target;
  if (el.id === 'recherche') {
    ui.filtre = el.value;
    document.getElementById('liste-jeux').innerHTML = V.listeJeux(ui.filtre);
  } else if (el.matches('input[data-index]') && ui.config) {
    ui.config.noms[Number(el.dataset.index)] = el.value;
  }
});

window.addEventListener('hashchange', () => afficher());

appliquerReglages();
afficher();

// Hors ligne pour la version web (PWA). Inutile dans l'app Android.
const natif = window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform();
if ('serviceWorker' in navigator && !natif && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
