"""Recette HTTP sur une pile de recette jetable.

Usage : python scripts/recette_systeme_configurable.py URL_CARNET_API URL_DICE_API
Le gestionnaire configuré dans le carnet doit publier DEMO avec FORCE (4d6,
conserver 3), EXPLORATION (valeur fixe), et un test pour chacun.
Crée une aventure et un personnage de recette, sans modifier le système publié.
"""
import argparse
import json
from pathlib import Path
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


def publier_demo(gestion):
    for identifiant, type_regle, parametres in (
        ("GEN", "GENERATE_DICE", {"faces": 6, "quantity": 4, "keep": 3}),
        ("FIXE", "FIXED_VALUE", {"value": 40}),
        ("D20", "ROLL_AGAINST_DIFFICULTY", {"faces": 20, "defaultDifficulty": 15}),
        ("D100", "ROLL_UNDER", {"faces": 100}),
    ):
        call(gestion, "POST", "/admin/rules", {
            "id": identifiant, "name": identifiant, "type": type_regle,
            "parameters": parametres,
        }, 201)
    systeme = call(gestion, "POST", "/admin/rule-systems", {
        "id": "DEMO", "name": "Démonstration",
        "attributes": [{"id": "FORCE", "label": "Force", "minimum": 3,
                        "maximum": 18, "creationRule": "GEN", "testRule": "D20"}],
        "skills": [{"id": "EXPLORATION", "label": "Exploration", "minimum": 0,
                    "maximum": 100, "creationRule": "FIXE", "testRule": "D100"}],
    }, 201)
    assert call(gestion, "POST", "/admin/rule-systems/DEMO/publish",
                {"version": systeme["version"]}, 201)["number"] == 1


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
        entrees = [e for e in vue["entrees"] if e["id"] == commande["id"]]
        assert len(entrees) == 1
        attendu = relay(contexte, "POST", fiche + "/tests/resolve",
                        {"demande": demande, "des": des})
        assert entrees[0]["donnees"]["total"] == str(attendu["total"])
        assert entrees[0]["donnees"]["reussite"] == str(attendu["reussite"]).lower()
        assert attendu["description"] in entrees[0]["contenu"]
        reprise = api("POST", journal, commande)
        assert reprise == vue, (vue, reprise)
        lecture = api("GET", journal)
        assert lecture == vue, (vue, lecture)
    assert relay(contexte, "GET", fiche) == creation
    print(f"Recette OK : aventure {aventure}, fiche {creation['id']}")

    return {"aventure": aventure, "journal": vue, "creation": creation, "contexte": contexte, "fiche": fiche}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("carnet")
    parser.add_argument("dice")
    parser.add_argument("--gestion")
    parser.add_argument("--state", type=Path)
    parser.add_argument("--after-restart", action="store_true")
    args = parser.parse_args()
    if args.after_restart:
        if not args.state:
            parser.error("--after-restart exige --state")
        state = json.loads(args.state.read_text())
        assert call(args.carnet, "GET", "/aventure/" + state["aventure"] + "/journal") == state["journal"]
        assert call(args.carnet, "POST", state["contexte"] + "/gestion-personnage/appeler",
                    {"method": "GET", "href": state["fiche"], "body": None}) == state["creation"]
        print("Persistance après redémarrage : OK")
    else:
        if args.gestion:
            publier_demo(args.gestion)
        state = recette(args.carnet, args.dice)
        if args.state:
            args.state.write_text(json.dumps(state))
