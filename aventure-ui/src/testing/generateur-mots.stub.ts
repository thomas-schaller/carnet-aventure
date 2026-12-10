import { signal } from '@angular/core';

/** Le réseau du générateur est testé séparément du journal et des formulaires de scène. */
export function generateurMotsDisponible() {
  return {
    charger() {}, tester() {}, signalerIndisponibilite(_message: string) {},
    urlSaisie: signal('http://localhost:8080'), chargement: signal(false), erreur: signal(''),
    peutGenerer: signal(true), tables: signal(['action1', 'action2', 'description1', 'description2']),
    etat: signal({ url: 'http://localhost:8080', disponible: true, tables: ['action1', 'action2', 'description1', 'description2'], message: 'Connexion réussie', dateTest: '' }),
  };
}
