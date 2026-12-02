import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculTarot } from '../www/js/model/tarot.js';
import { calculBelote } from '../www/js/model/belote.js';
import { totauxYams, valeurValide, grilleComplete } from '../www/js/model/yams.js';
import { molkky, nouvellePartie, jeuParId, estFinie, classement, enTete } from '../www/js/model/partie.js';

const somme = a => a.reduce((s, x) => s + x, 0);

test('Tarot : garde à 2 bouts, 48 points, 4 joueurs', () => {
  const r = calculTarot({ nbJoueurs: 4, preneur: 0, appele: null, contrat: 'garde', bouts: 2, points: 48, petitAuBout: 'aucun', poignee: 'aucune' });
  assert.equal(r.reussi, true);
  assert.equal(r.ecart, 7);
  assert.deepEqual(r.scores, [192, -64, -64, -64]);
});

test('Tarot : petite chutée à 0 bout, 50 points, 3 joueurs', () => {
  const r = calculTarot({ nbJoueurs: 3, preneur: 1, appele: null, contrat: 'petite', bouts: 0, points: 50, petitAuBout: 'aucun', poignee: 'aucune' });
  assert.equal(r.reussi, false);
  assert.deepEqual(r.scores, [31, -62, 31]);
});

test('Tarot : à 5 avec partenaire, petit au bout et poignée simple', () => {
  // Garde sans, 1 bout, 51 points : (25 + 0) x 4 = 100 ; petit au bout attaque +40 ; poignée +20 => 160
  const r = calculTarot({ nbJoueurs: 5, preneur: 0, appele: 2, contrat: 'garde-sans', bouts: 1, points: 51, petitAuBout: 'attaque', poignee: 'simple' });
  assert.equal(r.parDefenseur, 160);
  assert.deepEqual(r.scores, [320, -160, 160, -160, -160]);
  assert.equal(somme(r.scores), 0);
});

test('Tarot : à 5, le preneur seul prend 4 fois la mise', () => {
  const r = calculTarot({ nbJoueurs: 5, preneur: 3, appele: 3, contrat: 'petite', bouts: 3, points: 36, petitAuBout: 'aucun', poignee: 'aucune' });
  assert.deepEqual(r.scores, [-25, -25, -25, 100, -25]);
});

test('Tarot : petit au bout de la défense sur un contrat réussi', () => {
  // Garde, 2 bouts, 41 points : 25 x 2 = 50 ; petit au bout défense -20 => 30
  const r = calculTarot({ nbJoueurs: 4, preneur: 0, appele: null, contrat: 'garde', bouts: 2, points: 41, petitAuBout: 'defense', poignee: 'aucune' });
  assert.equal(r.parDefenseur, 30);
});

test('Belote : contrat réussi avec belote du preneur', () => {
  const r = calculBelote({ preneur: 0, points: 100, belote: 0, capot: null });
  assert.equal(r.issue, 'reussi');
  assert.deepEqual(r.scores, [120, 62]);
});

test('Belote : preneur dedans, la défense prend 162', () => {
  const r = calculBelote({ preneur: 1, points: 70, belote: null, capot: null });
  assert.equal(r.issue, 'dedans');
  assert.deepEqual(r.scores, [162, 0]);
});

test('Belote : dedans mais la belote reste au preneur', () => {
  const r = calculBelote({ preneur: 0, points: 60, belote: 0, capot: null });
  assert.equal(r.issue, 'dedans');
  assert.deepEqual(r.scores, [20, 162]);
});

test('Belote : la belote de la défense peut faire tomber le preneur', () => {
  // Preneur 85, défense 77 + 20 = 97 => dedans
  const r = calculBelote({ preneur: 0, points: 85, belote: 1, capot: null });
  assert.equal(r.issue, 'dedans');
  assert.deepEqual(r.scores, [0, 182]);
});

test('Belote : capot avec belote', () => {
  const r = calculBelote({ preneur: 0, points: 0, belote: 0, capot: 0 });
  assert.deepEqual(r.scores, [272, 0]);
});

test('Belote : litige à 81 partout', () => {
  const r = calculBelote({ preneur: 0, points: 81, belote: null, capot: null });
  assert.equal(r.issue, 'litige');
  assert.deepEqual(r.scores, [81, 81]);
});

test("Yam's : totaux et bonus", () => {
  const g = { as: 3, deux: 6, trois: 9, quatre: 12, cinq: 15, six: 18, brelan: 22, full: 25, petite: 30, chance: 21 };
  assert.deepEqual(totauxYams(g), { haut: 63, bonus: 35, bas: 98, total: 196 });
  assert.equal(grilleComplete(g), false);
});

test("Yam's : validation des valeurs", () => {
  assert.equal(valeurValide('trois', 9), true);
  assert.equal(valeurValide('trois', 10), false);
  assert.equal(valeurValide('six', 36), false);
  assert.equal(valeurValide('full', 25), true);
  assert.equal(valeurValide('full', 20), false);
  assert.equal(valeurValide('chance', 4), false);
  assert.equal(valeurValide('chance', 0), true);
  assert.equal(valeurValide('brelan', 30), true);
});

test('Mölkky : retour à 25 au-delà de 50', () => {
  assert.deepEqual(molkky([12, 12, 12, 10, 6]), { total: 25, elimine: false });
  assert.deepEqual(molkky([12, 12, 12, 10, 4]), { total: 50, elimine: false });
});

test('Mölkky : trois ratés de suite éliminent', () => {
  assert.deepEqual(molkky([5, 0, 0, 0, 12]), { total: 5, elimine: true });
  assert.deepEqual(molkky([0, 0, 3, 0, 0]), { total: 3, elimine: false });
});

test('Skyjo : fin à 100, le plus petit gagne', () => {
  const p = nouvellePartie(jeuParId('skyjo'), ['Jeanne', 'Paul']);
  p.manches.push({ scores: [12, 60] });
  assert.equal(estFinie(p), false);
  assert.deepEqual(enTete(p), [0]);
  p.manches.push({ scores: [-3, 45] });
  assert.equal(estFinie(p), true);
  assert.equal(classement(p)[0].nom, 'Jeanne');
});

test('Égalité : deux joueurs en tête partagent le rang 1', () => {
  const p = nouvellePartie(jeuParId('scrabble'), ['A', 'B', 'C']);
  p.manches.push({ scores: [10, 10, 4] });
  const c = classement(p);
  assert.deepEqual(c.map(l => l.rang), [1, 1, 3]);
  assert.deepEqual(enTete(p), [0, 1]);
});

test('Compteur libre sans limite ne se termine jamais tout seul', () => {
  const p = nouvellePartie(jeuParId('libre'), ['A', 'B'], { cible: null, plusBasGagne: true });
  p.manches.push({ scores: [5000, 1] });
  assert.equal(estFinie(p), false);
  assert.equal(classement(p)[0].nom, 'B');
});
