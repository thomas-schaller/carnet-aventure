# Navigation après une mise à jour

Un onglet déjà ouvert peut garder l’ancien JavaScript après le remplacement du
conteneur web. Une page chargée à la demande peut alors référencer un ancien
`chunk-*.js` qui n’existe plus dans l’image actuelle.

Les ressources JavaScript, CSS et source maps absentes renvoient **404**. Le
repli vers `index.html` est réservé aux routes de l’application. La page de
démarrage et la configuration runtime portent `Cache-Control: no-store` ; les
modules portent `no-cache` pour permettre leur revalidation.

Lors d’un échec d’import dynamique pendant une navigation, le carnet recharge
la destination demandée. Une garde en session limite cette reprise automatique
à une fois par minute, y compris si le rechargement échoue. Si le stockage est
indisponible ou qu’une reprise a déjà été tentée, un message et un bouton de
rechargement restent accessibles. Les autres erreurs ne déclenchent pas cette
reprise.

Après installation de ce correctif, un ancien onglet doit être rechargé une
première fois (`Ctrl+Maj+R`) pour utiliser le nouveau gestionnaire d’erreurs.
