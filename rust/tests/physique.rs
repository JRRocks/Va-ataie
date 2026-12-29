use camakau::physique::{ang, pas, reglage, Etat, RAD};
use camakau::vagues::{borne, doux, Ile, Mer, Onde, VAGUES};

const NOEUD: f64 = 1.944;
fn neuf(b: u32) -> Etat { match b { 0 => Etat::camakau(), 1 => Etat::pahi(), _ => Etat::holopuni() } }
/// Part à 2 m/s, vent du nord sur tribord, à `allure` degrés du vent.
fn lancer(b: u32, vent: f64, allure: f64) -> Etat {
    let cap = -allure * RAD;
    Etat { cap, bout: 1.0, vent, ecoute: 0.3, vx: cap.sin() * 2.0, vz: -cap.cos() * 2.0, ..neuf(b) }
}
/// Barreur et écoute automatiques.
fn mener(b: u32, s: &mut Etat, mer: &mut Mer, allure: f64, secondes: f64) {
    let dt = 1.0 / 60.0; pas(b, s, mer, 1e-4);
    for _ in 0..(secondes * 60.0) as usize {
        if s.vire == 0.0 && s.shunt == 0.0 {
            let c = borne(0.5 - 2.0 * (s.m.reel.abs() - allure * RAD) + 1.5 * s.giration * s.bout, 0.0, 1.0); s.pale += borne(c - s.pale, -dt * 0.6, dt * 0.6);
            let r = reglage(b, s.m.va, s.m.beta.abs()); s.ecoute += borne(r[0] - s.ecoute, -dt * 0.45, dt * 0.45); s.ecoute2 = s.ecoute;
        }
        mer.pas(dt, s.x, s.z); pas(b, s, mer, dt);
    }
}
fn mer_iles(u: f64) -> Mer {
    let mut m = Mer::lagon(); let k = borne(0.8 + u * 0.62, 1.0, 6.3);
    for i in 0..5 { m.ondes[i].a = if i == 4 { 0.34 * doux(6.5, 12.0, u) } else { VAGUES[i][0] * k }; }
    m.ondes[5] = Onde { kx: -0.045, kz: 0.06, w: 0.86, a: 0.8, ph: 0.0 }; m.ondes[6] = Onde { kx: 0.08, kz: 0.03, w: 0.92, a: 0.35, ph: 0.0 };
    for (i, o) in m.ondes.iter_mut().enumerate() { o.ph = i as f64 * 0.9; }
    m.nb_iles = 3.0; m.iles = [Ile { x: 260.0, z: 120.0, r: 150.0, w: 1.0 }, Ile { x: -400.0, z: 300.0, r: 220.0, w: 0.35 }, Ile { x: 100.0, z: -600.0, r: 180.0, w: 1.0 }];
    m.air = [0.8; 5]; m
}

/// Rejoue les traversées enregistrées avec le JavaScript d'origine : mer formée, îles, shunt ou virement, chavirages.
#[test]
fn identique_au_javascript() {
    let lignes: Vec<Vec<f64>> = include_str!("reference.csv").lines().filter(|l| !l.starts_with('#')).map(|l| l.split(',').map(|v| v.parse().unwrap()).collect()).collect();
    assert_eq!(lignes.len(), 18 * 12); let mut pire = 0f64;
    for essai in lignes.chunks(12) {
        let (b, u, allure) = (essai[0][0] as u32, essai[0][1], essai[0][2]); let mut mer = mer_iles(u);
        let mut s = Etat { cap: -allure * RAD, bout: 1.0, vent: u, ecoute: 0.3, ..neuf(b) }; let mut attendu = essai.iter();
        for i in 0..7200 {
            let t = i as f64 / 60.0;
            if s.shunt == 0.0 && s.vire == 0.0 { s.pale = 0.55 + 0.3 * (t * 0.19).sin(); s.ecoute = 0.4 + 0.3 * (t * 0.083).sin(); s.ecoute2 = s.ecoute; }
            if i == 2400 && s.chavire == 0.0 { if b > 0 { s.vire = 1e-6; s.vire_bord = s.bout; } else { s.ecoute = 0.0; s.shunt = 1e-6; } }
            mer.pas(1.0 / 60.0, s.x, s.z); pas(b, &mut s, &mer, 1.0 / 60.0);
            if (i + 1) % 600 == 0 {
                let l = attendu.next().unwrap(); assert_eq!(l[3] as usize, i + 1);
                for (v, a) in [s.x, s.z, s.cap, s.vx, s.vz, s.giration, s.gite, s.equip, s.pale, s.bome, s.chavire, s.bout].iter().zip(&l[4..]) {
                    let d = (v - a).abs(); pire = pire.max(d); assert!(d < 1e-6, "bateau {b}, vent {u}, allure {allure}, pas {} : {v} au lieu de {a}", i + 1);
                }
            }
        }
    }
    println!("écart maximal avec le JavaScript : {pire:e}");
}

#[test]
fn vitesses_stables_vent_de_cote() {
    for (b, attendu) in [(0, 7.9), (1, 5.6), (2, 6.1)] {
        let mut s = lancer(b, 6.0, 90.0); mener(b, &mut s, &mut Mer::PLATE.clone(), 90.0, 120.0);
        assert!((s.m.u * NOEUD - attendu).abs() < 0.1, "bateau {b} : {} nœuds", s.m.u * NOEUD);
    }
}

/// La fragilité du camakau est voulue : sans choquer, il chavire au-delà d'une vingtaine de nœuds. Les deux autres tiennent à 19 nœuds.
#[test]
fn chavirage() {
    for (b, vent, allure, renverse) in [(0, 9.0, 75.0, false), (0, 11.0, 75.0, true), (1, 10.0, 75.0, false), (2, 10.0, 75.0, false)] {
        let mut s = lancer(b, vent, allure); mener(b, &mut s, &mut Mer::PLATE.clone(), allure, 90.0);
        assert_eq!(s.chavire != 0.0, renverse, "bateau {b}, {vent} m/s");
    }
}

#[test]
fn shunt_et_virements() {
    let mut s = lancer(0, 6.0, 90.0); mener(0, &mut s, &mut Mer::PLATE.clone(), 90.0, 30.0); let cap = s.cap; s.ecoute = 0.0; s.shunt = 1e-6; let mut t = 0.0;
    while s.fini == 0.0 { pas(0, &mut s, &Mer::PLATE, 1.0 / 60.0); t += 1.0 / 60.0; assert!(t < 12.0); }
    assert!(s.bout == -1.0 && s.shunt == 0.0 && (t - 11.0f64).abs() < 0.1 && ang(s.cap - cap).abs() > 90.0 * RAD);
    for b in [1, 2] {
        let mut s = lancer(b, 6.0, 70.0); mener(b, &mut s, &mut Mer::PLATE.clone(), 70.0, 60.0); s.vire = 1e-6; s.vire_bord = s.bout; let mut t = 0.0;
        while s.fini == 0.0 { pas(b, &mut s, &Mer::PLATE, 1.0 / 60.0); t += 1.0 / 60.0; assert!(t < 22.0, "bateau {b} : virement manqué"); }
        assert!(s.bout == -1.0 && s.rate == 0.0);
    }
}

#[test]
fn meme_resultat_quel_que_soit_le_pas_de_temps() {
    for b in 0..3 {
        let v: Vec<f64> = [30.0, 240.0].iter().map(|f| { let mut s = lancer(b, 6.0, 90.0); s.pale = 0.6; for _ in 0..(60.0 * f) as usize { pas(b, &mut s, &Mer::PLATE, 1.0 / f); } s.m.u }).collect();
        assert!((v[0] - v[1]).abs() < 0.05, "bateau {b} : {v:?}");
    }
}

#[test]
fn mer_plate_sans_vagues() { assert_eq!(Mer::PLATE.hauteur(12.0, -7.0, 1.0), 0.0); assert!(Mer::lagon().hauteur(12.0, -7.0, 1.0).abs() < 0.12); }
