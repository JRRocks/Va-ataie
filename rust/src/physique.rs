//! Physique du camakau, du pahi et de l'holopuni : portage à l'identique de sources/physique/*.js.
//! Les explications de chaque réglage sont dans le JavaScript d'origine. Aucun réglage nouveau ici.
//! Plan de l'eau : x = est, z = sud. Caps en radians, sens horaire, 0 = nord.

use crate::vagues::{borne, Mer};
use std::f64::consts::PI;

pub const RAD: f64 = PI / 180.0;
pub const G: f64 = 9.81;
fn mel(a: f64, b: f64, t: f64) -> f64 { a + (b - a) * t }
pub fn ang(a: f64) -> f64 { let a = (a + PI) % (2.0 * PI); (if a < 0.0 { a + 2.0 * PI } else { a }) - PI }
/// Math.sign de JavaScript : 0 pour 0 (f64::signum donne 1).
fn signe(x: f64) -> f64 { if x > 0.0 { 1.0 } else if x < 0.0 { -1.0 } else { x } }
fn table(t: &[[f64; 2]], x: f64) -> f64 {
    for i in 1..t.len() { if x <= t[i][0] { return mel(t[i - 1][1], t[i][1], (x - t[i - 1][0]) / (t[i][0] - t[i - 1][0])); } }
    t[t.len() - 1][1]
}

/// État partagé avec le JavaScript : que des nombres, dans cet ordre (voir CHAMPS dans rust.js). Vrai = 1, faux = 0.
#[repr(C)]
#[derive(Clone, Default, Debug)]
pub struct Etat {
    pub x: f64, pub z: f64, pub cap: f64, pub bout: f64, pub vx: f64, pub vz: f64, pub giration: f64, pub ecoute: f64, pub pale: f64, pub equip: f64,
    pub equip_auto: f64, pub gite: f64, pub d_gite: f64, pub vent_de: f64, pub vent: f64, pub shunt: f64, pub chavire: f64, pub t: f64, pub bome: f64,
    pub ecoute2: f64, pub bome2: f64, pub vire: f64, pub rate: f64, pub cote: f64, pub vire_bord: f64,
    /// mis à 1 quand un changement de bout ou un virement vient de finir
    pub fini: f64,
    pub m: Mesures,
}
#[repr(C)]
#[derive(Clone, Default, Debug)]
pub struct Mesures {
    pub fx: f64, pub fz: f64, pub amx: f64, pub amz: f64, pub u: f64, pub w: f64, pub va: f64, pub beta: f64, pub reel: f64,
    pub pente: f64, pub alpha: f64, pub alpha2: f64, pub contre: f64, pub avant: f64, pub cote: f64, pub couple: f64, pub mr: f64, pub mouille: f64, pub hauteur: f64,
    pub pivot: f64, pub charge: f64, pub frein: f64, pub appui: f64, pub enfonce: f64, pub au_vent: f64,
}
impl Etat {
    fn chavire(&self) -> bool { self.chavire != 0.0 }
    pub fn camakau() -> Etat { Etat { cap: 90.0 * RAD, bout: -1.0, pale: 0.5, equip: 0.5, equip_auto: 1.0, vent: 6.0, bome: P.ecoute_max, ..Default::default() } }
    pub fn pahi() -> Etat { Etat { bome2: PA.bome_max, ..Etat::camakau() } }
    pub fn holopuni() -> Etat { Etat { bome: HO.bome_max, gite: 11.6 * RAD, ..Etat::camakau() } }
}

// ---------- poids, élan, rotation (inertie.js) ----------
struct Inertie { masse: f64, eau_av: f64, eau_cote: f64, lacet: f64, am0: f64, am1: f64, am2: f64, traine_rame: f64, demi: f64, large: f64, long: f64 }
const CAMAKAU: Inertie = Inertie { masse: 1020.0, eau_av: 50.0, eau_cote: 1880.0, lacet: 16300.0, am0: 850.0, am1: 2800.0, am2: 11000.0, traine_rame: 30.0, demi: 3.4, large: 1.1, long: 9.7 };
const PAHI: Inertie = Inertie { masse: 1345.0, eau_av: 70.0, eau_cote: 2340.0, lacet: 21400.0, am0: 1100.0, am1: 2650.0, am2: 15500.0, traine_rame: 28.0, demi: 3.4, large: 1.1, long: 9.45 };
const HOLOPUNI: Inertie = Inertie { masse: 365.0, eau_av: 20.0, eau_cote: 530.0, lacet: 3870.0, am0: 350.0, am1: 1200.0, am2: 4700.0, traine_rame: 12.0, demi: 3.2, large: 0.9, long: 9.1 };

struct Eau { pf: f64, pl: f64, dl: f64, uo: f64 }
/// Pente de l'eau sous la coque et vitesse de l'eau dans la vague.
fn eau_sous(s: &Etat, b: &Inertie, f: [f64; 2], mer: &Mer) -> Eau {
    let (e, l) = (b.demi, b.large);
    let h = |a: f64, c: f64, air: f64| mer.hauteur(s.x + f[0] * a - f[1] * c, s.z + f[1] * a + f[0] * c, air);
    let (at, ab, rt, rb) = (h(e, l, mer.air[0]), h(e, -l, mer.air[1]), h(-e, l, mer.air[2]), h(-e, -l, mer.air[3]));
    let k = mer.air[4]; let mut uo = 0.0;
    for (i, o) in mer.ondes.iter().enumerate() {
        if o.a < 1e-3 { continue; }
        let kk = o.kx.hypot(o.kz); let c = (o.kx * f[0] + o.kz * f[1]) / kk; let q = kk * c * e;
        let y = if i > 4 { mer.houle_en(o, s.x, s.z, i == 5) } else { k * o.a * (o.kx * (s.x - mer.ref_x) + o.kz * (s.z - mer.ref_z) + o.ph).sin() };
        uo += y * o.w * c * (if q.abs() < 0.01 { 1.0 } else { q.sin() / q });
    }
    Eau { pf: (at + ab - rt - rb) / (4.0 * e), pl: (at + rt - ab - rb) / (4.0 * l), dl: (at - ab - rt + rb) / (2.0 * l), uo }
}
fn elan(b: &Inertie, u: f64, pousse: f64, frein: f64, v: &Eau, dt: f64) -> f64 { let mm = b.masse + b.eau_av; let m = b.masse * G; (u + (pousse - m * v.pf + frein * v.uo) / mm * dt) / (1.0 + frein / mm * dt) }
fn glisse(b: &Inertie, w: f64, pousse: f64, frein: f64, v: &Eau, bout: f64, dt: f64) -> f64 { let mm = b.masse + b.eau_cote; (w + (pousse + bout * b.masse * G * v.pl) / mm * dt) / (1.0 + frein / mm * dt) }
fn tourner(s: &mut Etat, b: &Inertie, g: f64, u: f64, v: &Eau, dt: f64) {
    let q = if s.chavire() { 4.0 } else { 1.0 };
    let frein = |x: f64| (b.am0 + b.am1 * u.abs() + b.am2 * x.abs()) * q;
    let c = g * frein(g) - b.masse * G * v.dl * b.long * 0.119;
    s.giration = (s.giration + c / b.lacet * dt) / (1.0 + frein(s.giration) / b.lacet * dt); s.cap = ang(s.cap + s.giration * dt);
}

// ---------- camakau (simulation.js) ----------
struct Camakau { surface: f64, resist: f64, resist_flotteur: f64, resist0: f64, glisse_min: f64, ecoute_max: f64, inertie: f64, amort: f64, k_coque: f64, contrepoids: f64, equip_min: f64, equip_max: f64, equip_kg: f64, duree_shunt: f64, chavire: f64 }
const P: Camakau = Camakau { surface: 18.0, resist: 20.0, resist_flotteur: 7.0, resist0: 30.0, glisse_min: 8.0 * RAD, ecoute_max: 85.0 * RAD, inertie: 4200.0, amort: 5200.0, k_coque: 8000.0, contrepoids: 205.0, equip_min: 0.15, equip_max: 1.8, equip_kg: 225.0, duree_shunt: 11.0, chavire: 31.0 * RAD };
const CZ: [[f64; 2]; 9] = [[0.0, 0.0], [10.0, 0.55], [20.0, 1.1], [30.0, 1.5], [38.0, 1.65], [50.0, 1.35], [70.0, 0.7], [90.0, 0.12], [180.0, 0.0]];
const CX: [[f64; 2]; 9] = [[0.0, 0.17], [10.0, 0.23], [20.0, 0.38], [30.0, 0.6], [38.0, 0.9], [50.0, 1.2], [70.0, 1.42], [90.0, 1.5], [180.0, 0.3]];
const PIVOT: f64 = 1.0;
const BRAS_FLOTTEUR: f64 = 2.25;
/// angle de bôme : m sous le vent, m en avant, hauteur sur l'eau
const CENTRE: [[[f64; 2]; 7]; 3] = [
    [[8.0, 0.75], [17.0, 1.16], [30.0, 1.66], [45.0, 2.12], [60.0, 2.38], [75.0, 2.39], [85.0, 2.26]],
    [[8.0, -0.05], [17.0, 0.07], [30.0, 0.36], [45.0, 0.84], [60.0, 1.44], [75.0, 2.08], [85.0, 2.48]],
    [[8.0, 3.55], [17.0, 3.55], [30.0, 3.61], [45.0, 3.79], [60.0, 4.07], [75.0, 4.4], [85.0, 4.63]],
];
const FL_R: f64 = 0.12;
const FL_L: f64 = 4.6;
const FL_REPOS: f64 = 0.06;
fn hauteur_flotteur(g: f64) -> f64 { BRAS_FLOTTEUR * g.tan() - FL_REPOS }
/// (part mouillée, poussée en N)
fn flotteur_dans_leau(g: f64) -> (f64, f64) {
    let d = borne(-hauteur_flotteur(g), 0.0, 2.0 * FL_R); if d == 0.0 { return (0.0, 0.0); }
    let a = 2.0 * (1.0 - d / FL_R).acos(); (a / PI, 1025.0 * G * FL_L * FL_R * FL_R / 2.0 * (a - a.sin()))
}
fn angle_bome(e: f64) -> f64 { mel(P.ecoute_max, P.glisse_min, e) }

struct Voile { avant: f64, cote: f64, alpha: f64, bome: f64, contre: bool }
fn voile(va: f64, beta: f64, lim: f64) -> Voile {
    let q = 0.5 * 1.2 * P.surface * va * va;
    if beta <= 0.0 { let c = q * 0.55; return Voile { avant: -c * beta.cos(), cote: c * beta.sin(), alpha: 0.0, bome: lim, contre: true }; }
    let bome = lim.min(beta); let al = (beta - bome) / RAD; let (cz, cx) = (table(&CZ, al), table(&CX, al));
    Voile { avant: q * (cz * beta.sin() - cx * beta.cos()), cote: q * (cz * beta.cos() + cx * beta.sin()), alpha: al, bome, contre: false }
}

fn mesures(s: &Etat) -> Mesures {
    let f = [s.cap.sin(), -s.cap.cos()]; let am = [s.cap.cos() * s.bout, s.cap.sin() * s.bout];
    let u = s.vx * f[0] + s.vz * f[1]; let w = -(s.vx * am[0] + s.vz * am[1]);
    let (wx, wz) = (-s.vent_de.sin() * s.vent, s.vent_de.cos() * s.vent);
    let (ax, az) = (wx - s.vx, wz - s.vz); let af = ax * f[0] + az * f[1]; let al = -(ax * am[0] + az * am[1]);
    Mesures { fx: f[0], fz: f[1], amx: am[0], amz: am[1], u, w, va: af.hypot(al), beta: al.atan2(-af), reel: ang(s.vent_de - s.cap) * s.bout, ..Default::default() }
}

pub fn pas_camakau(s: &mut Etat, mer: &Mer, dt: f64) {
    s.t += dt;
    let mut m = mesures(s); let en_shunt = s.shunt > 0.0;
    if en_shunt {
        s.shunt += dt / P.duree_shunt; s.ecoute = 0f64.max(s.ecoute - dt * 0.8);
        if s.shunt >= 1.0 {
            s.shunt = 0.0; s.bout = -s.bout; s.cap = ang(s.cap + PI); s.ecoute = 0.0; s.fini = 1.0; s.pale = 0.5; s.bome = P.ecoute_max;
            // demi-tour : l'avant devient l'arrière, les quatre points d'eau échangent leur place
            let a = mer.air; let mer = Mer { air: [a[3], a[2], a[1], a[0], a[4]], ..mer.clone() };
            return pas_camakau(s, &mer, 1e-4);
        }
    }
    let mut v = voile(m.va, m.beta, angle_bome(s.ecoute));
    if en_shunt || s.chavire() { let c = 6.0 * m.va; v = Voile { avant: -c * m.beta.cos(), cote: c * m.beta.sin(), alpha: 0.0, bome: v.bome, contre: false }; }
    let cg = s.gite.cos(); let c2 = cg * cg; v.avant *= c2; v.cote *= c2;
    if !en_shunt { s.bome += (v.bome - s.bome) * 1f64.min(dt * 5.0); }

    // équipage et gîte
    let bd = v.bome / RAD; let (cx, cz, ch) = (table(&CENTRE[0], bd), table(&CENTRE[1], bd), table(&CENTRE[2], bd));
    let couple = v.cote * ch; let (mouille, poussee) = flotteur_dans_leau(s.gite);
    if s.equip_auto != 0.0 {
        let x = ((couple - P.k_coque * 0.05) / G - P.contrepoids) / P.equip_kg; let c = borne((x - P.equip_min) / (P.equip_max - P.equip_min), 0.0, 1.0);
        s.equip += borne(c - s.equip, -dt * 0.35, dt * 0.6);
    }
    let mr = (P.contrepoids + P.equip_kg * mel(P.equip_min, P.equip_max, s.equip)) * G; let co = s.gite.cos();
    if !s.chavire() {
        let mut c = couple - mr * co + poussee * BRAS_FLOTTEUR - P.k_coque * s.gite.min(0.22) - P.amort * s.d_gite;
        if mouille != 0.0 { c -= 9000.0 * s.d_gite; }
        s.d_gite += c / P.inertie * dt; s.gite = (-0.2f64).max(s.gite + s.d_gite * dt);
        if s.gite > P.chavire { s.chavire = 1.0; s.d_gite = 0.5; }
    } else { s.d_gite = 1.1f64.min(s.d_gite + dt * 0.7); s.gite = 1.75f64.min(s.gite + s.d_gite * dt); }

    // coque
    let (u, w) = (m.u, m.w); let fr = if s.chavire() { 260.0 } else { 0.0 };
    let b = &CAMAKAU; let e = eau_sous(s, b, [m.fx, m.fz], mer); let ue = u - e.uo; let barre = if en_shunt || s.chavire() { 0.0 } else { (s.pale - 0.5) * 2.0 };
    let ku = 22.0 + ue.abs() * (P.resist + P.resist_flotteur * mouille + b.traine_rame * barre * barre) + P.resist0 / ue.abs().max(0.25) + fr;
    let kl = 2180.0 * (0.36 * u.abs() + w.abs()) + 60.0 + fr;
    let u2 = elan(b, u, v.avant, ku, &e, dt); let w2 = glisse(b, w, v.cote, kl, &e, s.bout, dt);
    s.vx = m.fx * u2 - m.amx * w2; s.vz = m.fz * u2 - m.amz * w2; s.x += s.vx * dt; s.z += s.vz * dt;

    // rame, voile et flotteur font tourner la coque
    let mut g = 0.0;
    if !s.chavire() {
        g = -s.bout * barre * borne(0.085 * ue, -0.2, 0.36);
        m.pivot = if en_shunt || v.contre { 0.0 } else { cx * v.avant + (PIVOT - cz) * v.cote + BRAS_FLOTTEUR * P.resist_flotteur * mouille * u * u.abs() };
        g += s.bout * m.pivot / 18000.0 * borne(u / 2.0, 0.0, 1.0);
        let derive = borne(s.vx.hypot(s.vz) / 0.5, 0.0, 1.0) / (1.0 + u * u * 1.5) * (if en_shunt { 1.0 } else { 1.0 - 0.8 * s.ecoute });
        let e = ang(m.reel - 90.0 * RAD); let k = e.sin();
        g += s.bout * 0.13 * (if e.abs() > 90.0 * RAD { signe(e) * k.abs().max(0.6) } else { k }) * derive;
    }
    tourner(s, b, g, u, &e, dt);
    s.m = Mesures { pente: e.pf, u: u2, w: w2, alpha: v.alpha, contre: v.contre as u8 as f64, avant: v.avant, cote: v.cote, couple, mr, mouille, hauteur: hauteur_flotteur(s.gite), ..m };
}

// ---------- pahi (simulation_pahi.js) ----------
struct Mat { s: f64, mat: f64, recul: f64, h: f64 }
struct Pahi { voiles: [Mat; 2], creux: f64, pivot: f64, demi: f64, resist: f64, resist0: f64, lat: f64, bome_min: f64, bome_max: f64, raideur: f64, inertie: f64, amort: f64, equip_kg: f64, equip_min: f64, equip_max: f64, chavire: f64, tour: f64 }
const PA: Pahi = Pahi {
    voiles: [Mat { s: 9.84, mat: 1.585, recul: 0.805, h: 4.15 }, Mat { s: 6.62, mat: -1.267, recul: 0.733, h: 3.34 }],
    creux: 0.065, pivot: 1.1, demi: 1.056, resist: 40.0, resist0: 30.0, lat: 2630.0, bome_min: 10.0 * RAD, bome_max: 52.0 * RAD,
    raideur: 58000.0, inertie: 9000.0, amort: 15000.0, equip_kg: 150.0, equip_min: 0.3, equip_max: 2.0, chavire: 35.0 * RAD, tour: 14400.0,
};
fn bome_pahi(e: f64) -> f64 { mel(PA.bome_max, PA.bome_min, e) }

fn mesures_pahi(s: &mut Etat) -> Mesures {
    let mut m = mesures(s);
    if m.beta < 0.0 && (if m.beta > -PI / 2.0 { m.beta < -1.0 * RAD } else { m.beta > -172.0 * RAD }) {
        s.bout = -s.bout; s.gite = -s.gite; s.d_gite = -s.d_gite; s.bome = -s.bome; s.bome2 = -s.bome2; s.cote = -s.cote; m = mesures(s);
    }
    m.beta = m.beta.abs(); m.reel = m.reel.abs(); m
}
/// Virement de bord, commun au pahi et à l'holopuni. Renvoie la rotation vers le vent.
fn virement(s: &mut Etat, reel: f64, dt: f64, g: f64) -> f64 {
    s.vire += dt; s.pale += borne((if s.vire_bord == s.bout { 0.0 } else { 0.75 }) - s.pale, -dt * 0.8, dt * 0.8);
    let passe = s.vire_bord != s.bout;
    if passe && reel > 52.0 * RAD { s.vire = 0.0; s.fini = 1.0; s.pale = 0.5; } else if s.vire > 22.0 { s.vire = 0.0; s.rate = 5.0; s.pale = 0.8; }
    if passe { -g } else { g }
}

pub fn pas_pahi(s: &mut Etat, mer: &Mer, dt: f64) {
    s.t += dt; let m = mesures_pahi(s); let ec = [s.ecoute, s.ecoute2]; let cg = s.gite.cos(); let c2 = cg * cg;
    let (mut avant, mut cote, mut couple, mut pivot) = (0.0, 0.0, 0.0, 0.0); let mut alpha = [0.0; 2];
    for (i, q) in PA.voiles.iter().enumerate() {
        let mut v = voile(m.va, m.beta, bome_pahi(ec[i])); let k = q.s / P.surface * (if s.chavire() { 0.1 } else { 1.0 }) * c2; v.avant *= k; v.cote *= k; alpha[i] = v.alpha;
        let bo = if i == 1 { &mut s.bome2 } else { &mut s.bome }; *bo += (v.bome - *bo) * 1f64.min(dt * 2.5);
        let a = q.mat - q.recul * v.bome.cos(); let d = PA.creux + q.recul * v.bome.sin();
        avant += v.avant; cote += v.cote; couple += v.cote * (q.h + 0.13); pivot += d * v.avant + (PA.pivot - a) * v.cote;
    }
    let b = &PAHI; let poids = b.masse * G; let (co, si) = (s.gite.cos(), s.gite.sin());
    if s.equip_auto != 0.0 { let c = borne((couple - 1800.0) / 6000.0, 0.0, 1.0); s.equip += borne(c - s.equip, -dt * 0.3, dt * 0.4); }
    s.cote += (1.0 - s.cote) * 1f64.min(dt * 0.9);
    let eq = PA.equip_kg * G * mel(PA.equip_min, PA.equip_max, s.equip) * s.cote * co; let coques = signe(s.gite) * (PA.raideur * s.gite.abs()).min(poids * (PA.demi * co - 0.9 * si.abs()));
    if !s.chavire() {
        s.d_gite += (couple - eq - coques - PA.amort * s.d_gite) / PA.inertie * dt; s.gite += s.d_gite * dt;
        if s.gite > PA.chavire { s.chavire = 1.0; s.d_gite = 0.4; }
    } else { s.d_gite = 1f64.min(s.d_gite + dt * 0.6); s.gite = 1.75f64.min(s.gite + s.d_gite * dt); }
    let charge = borne(coques / (poids * PA.demi), -1.0, 1.0); let hauteur = 2.0 * PA.demi * s.gite.sin() - 0.36;

    let (u, w) = (m.u, m.w); let fr = if s.chavire() { 400.0 } else { 0.0 }; let frein = u * u.abs() * PA.resist;
    let h = eau_sous(s, b, [m.fx, m.fz], mer); let ue = u - h.uo; let barre = if s.vire != 0.0 || s.chavire() { 0.0 } else { (s.pale - 0.5) * 2.0 };
    let ku = 22.0 + ue.abs() * (PA.resist + b.traine_rame * barre * barre) + PA.resist0 / ue.abs().max(0.25) + fr; let kl = PA.lat * (0.36 * u.abs() + w.abs()) + 60.0 + fr;
    let u2 = elan(b, u, avant, ku, &h, dt); let w2 = glisse(b, w, cote, kl, &h, s.bout, dt);
    s.vx = m.fx * u2 - m.amx * w2; s.vz = m.fz * u2 - m.amz * w2; s.x += s.vx * dt; s.z += s.vz * dt;

    let mut lof = 0.0; pivot -= PA.demi * frein * 0.6 * charge;
    if !s.chavire() && s.vire != 0.0 { lof = virement(s, m.reel, dt, borne(0.075 * u, 0.0, 0.2) + 0.09); }
    else if !s.chavire() {
        lof = -barre * borne(0.08 * ue, -0.2, 0.34) * borne(m.reel / 0.35, 0.0, 1.0) + pivot / PA.tour * borne(u / 2.0, 0.0, 1.0);
        let derive = borne(s.vx.hypot(s.vz) / 0.5, 0.0, 1.0) / (1.0 + u * u * 1.5); lof += 0.1 * (m.reel - 90.0 * RAD).sin() * derive;
    }
    s.rate = 0f64.max(s.rate - dt); let g = s.bout * lof; tourner(s, b, g, u, &h, dt);
    s.m = Mesures { pente: h.pf, u: u2, w: w2, alpha: alpha[0], alpha2: alpha[1], contre: 0.0, avant, cote, couple, pivot, charge, mouille: 1.0, hauteur, ..m };
}

// ---------- holopuni (simulation_holopuni.js) ----------
struct Holopuni { surface: f64, mat: f64, recul: f64, h: f64, creux: f64, pivot: f64, resist: f64, resist0: f64, lat: f64, bome_min: f64, bome_max: f64, bras: f64, haut: f64, resist_ama: f64, equip_kg: f64, equip_min: f64, equip_max: f64, bascule: f64, inertie: f64, amort: f64, chavire: f64, tour: f64 }
const HO: Holopuni = Holopuni {
    surface: 9.69, mat: 1.275, recul: 1.188, h: 3.42, creux: 0.09, pivot: 1.1, resist: 15.0, resist0: 18.0, lat: 1240.0, bome_min: 8.0 * RAD, bome_max: 80.0 * RAD,
    bras: 1.94, haut: 0.4, resist_ama: 4.0, equip_kg: 75.0, equip_min: 0.0, equip_max: 1.5, bascule: 1700.0, inertie: 900.0, amort: 2600.0, chavire: 40.0 * RAD, tour: 6500.0,
};
const AMA_KG: [[f64; 2]; 9] = [[0.0, 0.0], [0.05, 12.0], [0.1, 46.0], [0.15, 91.0], [0.2, 140.0], [0.25, 190.0], [0.3, 232.0], [0.36, 268.0], [0.47, 298.0]];
fn bome_holo(e: f64) -> f64 { mel(HO.bome_max, HO.bome_min, e) }

pub fn pas_holopuni(s: &mut Etat, mer: &Mer, dt: f64) {
    s.t += dt; let m = mesures_pahi(s); let cg = s.gite.cos(); let c2 = cg * cg;
    let mut v = voile(m.va, m.beta, bome_holo(s.ecoute)); let k = HO.surface / P.surface * (if s.chavire() { 0.1 } else { 1.0 }) * c2;
    v.avant *= k; v.cote *= k; s.bome += (v.bome - s.bome) * 1f64.min(dt * 3.0);
    let (u, w) = (m.u, m.w); let co = s.gite.cos(); let couple = v.cote * (HO.h + 0.12);
    let e_s = HO.bras * s.gite.sin() - HO.haut * co; let e_v = -HO.bras * s.gite.sin() - HO.haut * co; let p_s = table(&AMA_KG, 0f64.max(e_s)) * G; let p_v = table(&AMA_KG, 0f64.max(e_v)) * G;
    if s.equip_auto != 0.0 { let c = borne((couple - 500.0) / 1800.0, 0.0, 1.0); s.equip += borne(c - s.equip, -dt * 0.35, dt * 0.5); }
    s.cote += (1.0 - s.cote) * 1f64.min(dt * 1.1);
    let eq = HO.equip_kg * G * mel(HO.equip_min, HO.equip_max, s.equip) * s.cote * co;
    let fre = |e: f64| (if e > 0.0 { HO.resist_ama * 1.6f64.min(e / 0.13) } else { 0.0 }) * u * u.abs(); let (frein, frein_v) = (fre(e_s), fre(e_v));
    if !s.chavire() {
        s.d_gite += (couple - eq - (p_s - p_v) * HO.bras * co + HO.bascule * s.gite.sin() - HO.amort * s.d_gite) / HO.inertie * dt; s.gite += s.d_gite * dt;
        if s.gite > HO.chavire { s.chavire = 1.0; s.d_gite = 0.4; }
    } else { s.d_gite = 1.1f64.min(s.d_gite + dt * 0.6); s.gite = 1.75f64.min(s.gite + s.d_gite * dt); }

    let b = &HOLOPUNI; let h = eau_sous(s, b, [m.fx, m.fz], mer); let ue = u - h.uo; let barre = if s.vire != 0.0 || s.chavire() { 0.0 } else { (s.pale - 0.5) * 2.0 };
    let fr = if s.chavire() { 160.0 } else { 0.0 };
    let ku = 12.0 + ue.abs() * (HO.resist + b.traine_rame * barre * barre) + (frein + frein_v) / (if u == 0.0 { 1.0 } else { u }) + HO.resist0 / ue.abs().max(0.25) + fr;
    let kl = HO.lat * (0.36 * u.abs() + w.abs()) + 60.0 + fr;
    let u2 = elan(b, u, v.avant, ku, &h, dt); let w2 = glisse(b, w, v.cote, kl, &h, s.bout, dt);
    s.vx = m.fx * u2 - m.amx * w2; s.vz = m.fz * u2 - m.amz * w2; s.x += s.vx * dt; s.z += s.vz * dt;

    let a = HO.mat - HO.recul * v.bome.cos(); let d = HO.creux + HO.recul * v.bome.sin(); let pivot = d * v.avant + (HO.pivot - a) * v.cote - HO.bras * (frein - frein_v); let mut lof = 0.0;
    if !s.chavire() && s.vire != 0.0 { lof = virement(s, m.reel, dt, borne(0.075 * u, 0.0, 0.22) + 0.1); }
    else if !s.chavire() {
        lof = -barre * borne(0.1 * ue, -0.2, 0.42) * borne(m.reel / 0.35, 0.0, 1.0) + pivot / HO.tour * borne(u / 2.0, 0.0, 1.0);
        let e = m.reel - 90.0 * RAD; let derive = borne(s.vx.hypot(s.vz) / 0.5, 0.0, 1.0) / (1.0 + u * u * 1.5); lof += 0.1 * e.sin() * derive;
    }
    s.rate = 0f64.max(s.rate - dt); let g = s.bout * lof; tourner(s, b, g, u, &h, dt);
    s.m = Mesures { pente: h.pf, u: u2, w: w2, alpha: v.alpha, contre: 0.0, avant: v.avant, cote: v.cote, couple, pivot, frein, appui: p_s / G, enfonce: borne(e_s / 0.47, 0.0, 1.0),
        au_vent: (e_v > 0.0) as u8 as f64, mouille: if e_s > 0.0 || e_v > 0.0 { 1.0 } else { 0.0 }, hauteur: -1.0, ..m };
}

/// Écoute idéale, plage où l'on garde 90 % de la poussée, et cette poussée : [idéal, min, max, force].
pub fn reglage(bateau: u32, va: f64, beta: f64) -> [f64; 4] {
    let bome = [angle_bome, bome_pahi, bome_holo][bateau.min(2) as usize];
    let mut f = [0.0; 41]; let (mut best, mut e) = (-1e9, 0usize);
    for (i, x) in f.iter_mut().enumerate() { let a = voile(va, beta, bome(i as f64 / 40.0)).avant; *x = a; if a > best { best = a; e = i; } }
    let (mut a, mut b) = (e, e);
    while a > 0 && f[a - 1] > 0.9 * best { a -= 1; } while b < 40 && f[b + 1] > 0.9 * best { b += 1; }
    [e as f64 / 40.0, a as f64 / 40.0, b as f64 / 40.0, best]
}
pub fn pas(bateau: u32, s: &mut Etat, mer: &Mer, dt: f64) { match bateau { 0 => pas_camakau(s, mer, dt), 1 => pas_pahi(s, mer, dt), _ => pas_holopuni(s, mer, dt) } }
