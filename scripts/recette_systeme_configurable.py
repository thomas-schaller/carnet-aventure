"""Recette HTTP sur une pile de recette jetable.

Usage : python scripts/recette_systeme_configurable.py URL_CARNET_API URL_DICE_API
Le gestionnaire configuré dans le carnet doit publier DEMO avec FORCE (4d6,
conserver 3), EXPLORATION (valeur fixe), et un test pour chacun.
Crée une aventure et un personnage de recette, sans modifier le système publié.
"""
import json
import sys
import urllib.error
import urllib.request
import uuid


def call(base, method, path, body=None, expected=200):
    data = None if body is None else json.dumps(body).encode()
    request = urllib.request.Request(
        base.rstrip("/") + path, data=data, method=method,
        headers={"Content-Type": "application/json"},
    )
    try:
        response = urllib.request.urlopen(request, timeout=20)
    except urllib.error.HTTPError as error:
        response = error
    with response:
        payload = response.read().decode()
        if response.status != expected:
            raise RuntimeError(f"{method} {path}: {response.status}, attendu {expected}: {payload}")
        if expected >= 400 or not payload:
            return payload
        return json.loads(payload)


def recette(carnet, dice):
    def api(method, path, body=None, expected=200):
        return call(carnet, method, path, body, expected)

    def relay(path, method, href, body=None, expected=200):
        return api("POST", path + "/gestion-personnage/appeler",
                   {"method": method, "href": href, "body": body}, expected)

    def lancer(groupes):
        result = call(dice, "POST", "/rolls",
                      {"groups": [{**group, "modifier": 0} for group in groupes]})
        assert len(result["groups"]) == len(groupes)
        for group, raw in zip(groupes, result["groups"]):
            assert group["faces"] == raw["faces"]
            assert len(raw["values"]) == group["quantity"]
        return [raw["values"] for raw in result["groups"]]

    assert {"DND_2024", "THE_ONE_RING_2E", "DEMO"} <= {
        s["id"] for s in api("GET", "/aventure/systemes-jeu")
    }, "Publier d'abord le système DEMO."
    suffix = str(uuid.uuid4())[:8]
    aventure = api("POST", "/aventure/creer", {"titre": "Recette " + suffix, "systemeJeu": "DEMO"})
    route = f"/aventure/{aventure}"
    api("POST", route + "/personnage", {"name": "PNJ narratif", "description": "Sans fiche"})
    creation = relay("", "POST", "/api/v1/character-creations",
                     {"name": "PJ " + suffix, "system": "DEMO"}, 201)
    joueur = api("POST", route + "/personnage-joueur",
                 {"nom": creation["name"], "creationId": creation["id"]})["id"]
    contexte = route + "/personnage/" + joueur
    fiche = "/api/v1/character-creations/" + creation["id"]
    brut = lancer([{"faces": 6, "quantity": 4}])[0]
    creation = relay(contexte, "PUT", fiche + "/configurable/roll", {
        "version": creation["version"], "group": "CARACTERISTIQUES",
        "field": "FORCE", "dice": brut,
    })
    assert creation["data"]["attributes"][0]["dice"] == brut
    assert creation["data"]["attributes"][0]["value"] == sum(sorted(brut)[-3:])
    creation = relay(contexte, "POST", fiche + "/configurable/finalize",
                     {"version": creation["version"]}, 201)
    assert creation["status"] == "FINALIZED"
    reloaded = next(a for a in api("GET", "/aventure/all") if a["id"] == aventure)
    assert reloaded["systemeJeu"] == "DEMO"
    assert any(p["id"] == joueur and p["referenceFiche"]["id"] == creation["id"]
               for p in reloaded["personnages"])
    assert any(p["name"] == "PNJ narratif" and p["referenceFiche"] is None
               for p in reloaded["personnages"])
    api("PUT", route + "/systeme-jeu", {"systemeJeu": "DND_2024"}, 400)
    journal = route + "/journal"
    vue = api("GET", journal)
    assert not vue["entrees"], "Le tirage de création ne doit pas écrire au journal."
    numero = vue["numeroScene"]
    api("POST", journal, {"id": str(uuid.uuid4()), "numeroScene": numero,
                          "type": "TEST_SCENE", "contenu": "Recette"})
    tests = journal + "/personnages/" + joueur + "/tests"
    catalogue = api("GET", tests)
    assert {"caracteristique:FORCE", "competence:EXPLORATION"} <= {
        t["id"] for t in catalogue["tests"]
    }
    for identifiant in ("caracteristique:FORCE", "competence:EXPLORATION"):
        demande = {"version": catalogue["version"], "test": identifiant, "options": {}}
        plan = api("POST", tests + "/prepare", demande)
        des = lancer(plan["groupes"])
        commande = {"id": str(uuid.uuid4()), "numeroScene": numero, "type": "ACTION_PJ",
                    "contenu": identifiant, "personnageId": joueur, "resolution": True,
                    "choix": demande, "desTest": des, "ficheId": creation["id"]}
        vue = api("POST", journal, commande)
        assert any(e["id"] == commande["id"] for e in vue["entrees"])
        assert api("POST", journal, commande) == vue
        assert api("GET", journal) == vue
    assert relay(contexte, "GET", fiche) == creation
    print(f"Recette OK : aventure {aventure}, fiche {creation['id']}")


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    recette(*sys.argv[1:])
