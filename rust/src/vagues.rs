//! La mer : partie calcul de sources/meteo/vagues.js, à l'identique.
//! Ondes 0 à 4 : mer du vent ; 5 : houle, modifiée par les îles ; 6 : seconde houle, seulement masquée par elles.

use std::f64::consts::PI;

pub fn borne(v: f64, a: f64, b: f64) -> f64 { a.max(b.min(v)) }
pub fn doux(a: f64, b: f64, x: f64) -> f64 { let x = borne((x - a) / (b - a), 0.0, 1.0); x * x * (3.0 - 2.0 * x) }

#[repr(C)]
#[derive(Clone, Copy, Default, Debug)]
pub struct Onde { pub kx: f64, pub kz: f64, pub w: f64, pub a: f64, pub ph: f64 }

#[repr(C)]
#[derive(Clone, Copy, Default, Debug)]
pub struct Ile { pub x: f64, pub z: f64, pub r: f64, pub w: f64 }

/// Même contenu que MER en JavaScript. `air` : hauteur du clapot (MER.air) lue par la météo aux cinq points
/// dont la pirogue a besoin : avant tribord, avant bâbord, arrière tribord, arrière bâbord, centre.
#[repr(C)]
#[derive(Clone, Debug)]
pub struct Mer { pub ref_x: f64, pub ref_z: f64, pub ondes: [Onde; 7], pub nb_iles: f64, pub iles: [Ile; 3], pub air: [f64; 5] }

/// amplitude, kx, kz, pulsation, pour un vent du nord
pub const VAGUES: [[f64; 4]; 5] = [[0.05, 0.09, 0.33, 1.7], [0.032, -0.24, 0.47, 2.1], [0.02, 0.52, 0.83, 2.9], [0.011, -1.15, 1.35, 4.0], [0.0, 0.03, 0.17, 1.31]];

impl Mer {
    pub const PLATE: Mer = Mer { ref_x: 0.0, ref_z: 0.0, ondes: [Onde { kx: 0.0, kz: 0.0, w: 0.0, a: 0.0, ph: 0.0 }; 7], nb_iles: 0.0, iles: [Ile { x: 0.0, z: 0.0, r: 0.0, w: 0.0 }; 3], air: [1.0; 5] };

    pub fn lagon() -> Mer {
        let mut m = Mer::PLATE;
        for (o, v) in m.ondes.iter_mut().zip(VAGUES) { *o = Onde { a: v[0], kx: v[1], kz: v[2], w: v[3], ph: 0.0 }; }
        m
    }

    /// Fait avancer les phases, suivies au droit de la pirogue.
    pub fn pas(&mut self, dt: f64, x: f64, z: f64) {
        let (rx, rz) = (self.ref_x, self.ref_z);
        for o in &mut self.ondes { o.ph = (o.ph + o.kx * (x - rx) + o.kz * (z - rz) - o.w * dt) % (2.0 * PI); }
        self.ref_x = x; self.ref_z = z;
    }

    /// Une houle et les îles : réfraction, ombre, diffraction, rebond devant une côte raide.
    pub fn houle_en(&self, o: &Onde, x: f64, z: f64, entiere: bool) -> f64 {
        if o.a < 1e-3 { return 0.0; }
        let k = o.kx.hypot(o.kz); let (dx, dz) = (o.kx / k, o.kz / k); let (rx, rz) = (self.ref_x, self.ref_z);
        let mut ph = o.kx * (x - rx) + o.kz * (z - rz) + o.ph; let mut am = 1.0; let mut h = 0.0;
        for i in &self.iles[..(self.nb_iles as usize).min(3)] {
            let (cx, cz, r) = (x - i.x, z - i.z, i.r);
            let a = cx * dx + cz * dz; let b = -cx * dz + cz * dx; let ab = b.abs(); let d = cx.hypot(cz) + 0.01; let ext = (d - r).max(0.0);
            if d > r * 12.0 { continue; }
            am *= 1.0 - 0.93 * doux(0.0, r * 0.5, a) * (1.0 - doux(r * 0.7, r * (1.15 + 0.1 * a.max(0.0) / r), ab)) * (-a.max(0.0) / (r * 7.0)).exp();
            am *= doux(r * 0.75, r * 1.02, d);
            if !entiere { continue; }
            ph += 0.8 * k * r * 0.35 * (-ext / (r * 0.35)).exp(); am *= 1.0 + 0.3 * (-ext / (r * 0.15)).exp();
            let m = doux(-r * 0.1, r * 0.6, a) * (1.0 - doux(r * 0.9, r * 1.7, ab)) * (-a.max(0.0) / (r * 9.0)).exp() * doux(r * 0.85, r * 1.05, d) * 0.68;
            if m > 0.005 {
                for e in [-1.0, 1.0] {
                    let (fx, fz) = (i.x - dz * r * e, i.z + dx * r * e); let q = (x - fx).hypot(z - fz) + 0.01;
                    h += o.a * m * (r / (r + q)).sqrt() * (o.kx * (fx - rx) + o.kz * (fz - rz) + o.ph + k * q).sin();
                }
            }
            let n = i.w * 0.4 * doux(0.0, r * 0.6, -a) * (-ext / (r * 0.9)).exp();
            if n > 0.005 { h += o.a * n * (o.kx * (i.x - dx * r - rx) + o.kz * (i.z - dz * r - rz) + o.ph + k * (d - r)).sin(); }
        }
        h + am * o.a * ph.sin()
    }

    /// Hauteur de l'eau en un point. `air` : valeur de MER.air en ce point.
    pub fn hauteur(&self, x: f64, z: f64, air: f64) -> f64 {
        let mut h = 0.0;
        for o in &self.ondes[..5] { h += o.a * (o.kx * (x - self.ref_x) + o.kz * (z - self.ref_z) + o.ph).sin(); }
        h * air + (self.houle_en(&self.ondes[5], x, z, true) + self.houle_en(&self.ondes[6], x, z, false))
    }
}
