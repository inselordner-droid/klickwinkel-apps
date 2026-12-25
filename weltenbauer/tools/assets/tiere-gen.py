# Erzeugt tiere.json (Quellen, Clips, Größen und Verhalten der animierten Tiere). Nur bei Änderungen neu laufen lassen.
import json, os
def t(reich, v, run, r, scheu): return {"reich": reich, "v": v, "run": run, "r": r, "scheu": scheu}
AP = "Animated Animal Pack-zip/{d}.glb/{f}.fbx"
def ap(base, d, f, h, tier, attack="Attack"):
    c = {"idle": "Idle", "walk": "Walk", "run": "Gallop", "jump": "Gallop_Jump", "eat": "Eating", "attack": attack, "hit": "Idle_HitReact_Left", "die": "Death"}
    return {"base": base, "src": AP.format(d=d, f=f), "clips": c, "h": h, "tier": tier}
FP = "Animated Fish Pack by @Quaternius/Animated Fish Pack by @Quaternius/FBX/{f}.fbx"
def fp(base, f, size, tier, clip="Swim"): return {"base": base, "src": FP.format(f=f), "clips": {"swim": clip}, **size, "tier": tier}
AN = "Animals Pack by Quaternius/Animals Pack by Quaternius/FBX/{f}.fbx"
def dino(base, d, f, p, h, tier):
    c = {k: p + "_" + v for k, v in {"idle": "Idle", "walk": "Walk", "run": "Run", "jump": "Jump", "attack": "Attack", "die": "Death"}.items()}
    return {"base": base, "src": f"Animated Dinosaur Bundle-zip/{d}/{f}.fbx", "clips": c, "h": h, "tier": tier}
def mon(base, src, p, size, tier, extra):
    return {"base": base, "src": src, "clips": {k: p + v for k, v in extra.items()}, **size, "tier": tier}
M = {
 "zoo": [
  ap("alpaca", "Alpaca", "Alpaca", 1.7, t("land", .9, 4, 8, True), "Attack_Headbutt"),
  ap("bull", "Bull", "Bull", 1.9, t("land", .8, 5, 8, False), "Attack_Headbutt"),
  ap("cow", "Cow", "Cow", 1.75, t("land", .7, 3, 7, True), "Attack_Headbutt"),
  ap("stag", "Stag", "Stag", 2.3, t("land", 1.2, 7, 12, True), "Attack_Headbutt"),
  ap("deer", "Deer", "Deer", 1.6, t("land", 1.2, 7, 12, True), "Attack_Headbutt"),
  ap("donkey", "Donkey", "Donkey", 1.7, t("land", .9, 4.5, 8, True), "Attack_Kick"),
  ap("fox", "Fox", "Fox", .8, t("land", 1.1, 6, 10, True)),
  ap("horse", "Horse", "Horse", 2.2, t("land", 1.4, 8, 14, True), "Attack_Kick"),
  ap("horse_white", "White Horse", "Horse_White", 2.2, t("land", 1.4, 8, 14, True), "Attack_Kick"),
  ap("husky", "Husky", "Husky", 1.0, t("land", 1.2, 6, 10, False)),
  ap("shibainu", "Shiba Inu", "ShibaInu", .75, t("land", 1.1, 5.5, 8, False)),
  ap("wolf", "Wolf", "Wolf", 1.15, t("land", 1.3, 7, 14, False)),
  {"base": "chick", "src": AN.format(f="Chick"), "clips": {"idle": "ArmatureAction"}, "h": .4, "rotY": -90, "farben": {"Material.001": "#FFD84A", "Material.002": "#F08A24"}, "tier": t("land", .4, 2, 4, True)},
  {"base": "bird", "src": AN.format(f="bird"), "clips": {"fly": "^ArmatureAction"}, "w": .7, "farben": {"Material.002": "#5E9ED6", "Material.006": "#F7B23B"}, "tier": t("luft", 3, 7, 14, True)},
  fp("dolphin", "Dolphin", {"len": 2.4}, t("wasser", 2.2, 6, 14, False)),
  fp("whale", "Whale", {"len": 8}, t("wasser", 1.2, 3, 20, False)),
  fp("fish1", "Fish1", {"len": .7}, t("wasser", .8, 3, 6, True)),
  fp("fish2", "Fish2", {"len": .75}, t("wasser", .8, 3, 6, True), "Swim"),
  fp("fish3", "Fish3", {"len": .6}, t("wasser", .7, 3, 5, True)),
  fp("manta", "Manta ray", {"w": 3.5}, t("wasser", 1, 3, 14, True)),
  fp("reefshark", "Shark", {"len": 2.6}, t("wasser", 1.6, 5, 16, False)),
  {"base": "shark", "src": "Shark by Quaternius - YYsK3gRCBZ.glb", "clips": {"swim": r"\|Swim\|", "run": "Swim_Fast", "attack": "Swim_Bite"}, "len": 4.2, "tier": t("wasser", 1.6, 5.5, 18, False)},
  mon("bat", "Bat by Quaternius - hNO9XvjlKa/Bat.fbx", "Bat_", {"h": .55}, t("luft", 2.5, 6, 10, False), {"fly": "Flying", "attack": "Attack", "hit": "Hit", "die": "Death"}),
  mon("dragon", "Dragon by Quaternius - VBvzjFIYws/Dragon.fbx", "Dragon_", {"h": 2.6}, t("luft", 3, 8, 22, False), {"fly": "Flying", "attack": "Attack", "hit": "Hit", "die": "Death"}),
  mon("slime", "Slime by Quaternius - LyjSUKHKnh/Slime.fbx", "Slime_", {"h": .9}, t("land", .6, 2, 5, False), {"idle": "Idle", "walk": "Walk", "attack": "Attack", "die": "Death"}) | {"rotY": -90},
 ],
 "dinos": [
  dino("trex", "T-Rex", "Trex", "TRex", 5, t("land", 1.6, 7, 18, False)),
  dino("velociraptor", "Velociraptor", "Velociraptor", "Velociraptor", 1.8, t("land", 1.6, 8, 14, False)),
  dino("triceratops", "Triceratops", "Triceratops", "Triceratops", 3, t("land", 1, 5, 12, False)),
  dino("stegosaurus", "Stegosaurus", "Stegosaurus", "Stegosaurus", 3.6, t("land", .8, 3.5, 12, True)),
  {**dino("apatosaurus", "Apatosaurus", "Apatosaurus", "Apatosaurus", 6, t("land", 1, 3, 16, True)), "clips": {"idle": "Apatosaurus_Idle", "walk": "Apatosaurus_Walk", "run": "Apatosaurus_Run", "jump": "Apatosaurus_Jump", "attack": "Apatosaurus_Attack", "die": "Stegosaurus_Death"}},
  dino("parasaurolophus", "Parasaurolophus", "Parasaurolophus", "Parasaurolophus", 4, t("land", 1.2, 6, 14, True)),
 ],
}
M["drache"] = [{"base": "dragon", "src": "Dragon Rigged by na3ee1 - WIOTISRjeX.glb", "clips": {"idle": "idle", "walk": "walk", "fly": "fly"}, "bau": "fluegel", "h": 3.3, "tier": t("luft", 4, 10, 30, False)}]
# Weltraum-Figuren (Ultimate Space Kit): ohne Feld tier
def sp(base, d, f, h, clips, **o): return {"base": base, "src": f"Ultimate Space Kit-zip/{d}/{f}.fbx", "clips": clips, "h": h, **o}
ASTRO = {"idle": "Idle", "walk": "Walk", "run": "Run", "jump": "Jump", "attack": "Punch", "hit": "HitReact", "die": "Death"}
MECH = {"idle": "Idle", "walk": "Walk", "run": "Run", "jump": "Jump", "attack": "Kick", "hit": "HitRecieve_1", "die": "Death"}
FLUG = {"idle": "Flying_Idle", "fly": "Fast_Flying", "attack": "Headbutt", "hit": "HitReact", "die": "Death"}
M["astro"] = [
 *[sp("astronaut_" + k, "Astronaut", "Astronaut_" + f, 1.8, ASTRO, ohne="Pistol") for k, f in (("bee", "BarbaraTheBee"), ("flamingo", "FernandoTheFlamingo"), ("frog", "FinnTheFrog"))],
 sp("mech_bee", "Mech-4UvIHxnoSR", "Mech_BarbaraTheBee", 3, MECH), sp("mech_frog", "Mech-o3Ps8z8ByP", "Mech_FinnTheFrog", 3, MECH),
 sp("mech_flamingo", "Mech", "Mech_FernandoTheFlamingo", 3.3, MECH), sp("mech_panda", "Mech", "Mech_RaeTheRedPanda", 3, MECH),
 sp("alien_large", "Enemy Large", "Enemy_Large", 2.1, ASTRO), sp("alien_flying", "Enemy Flying", "Enemy_Flying", 1.3, FLUG), sp("alien_small", "Enemy Small", "Enemy_ExtraSmall", .8, FLUG),
]
json.dump(M, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "tiere.json"), "w"), indent=1, ensure_ascii=False)
