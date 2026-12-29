//! Calculs du jeu Camakau en Rust. Le JavaScript écrit l'état et la mer dans la mémoire partagée, appelle `avancer`
//! une fois par pas, puis relit l'état. Adaptateur : sources/physique/rust.js.
pub mod physique;
pub mod vagues;

use physique::Etat;
use std::cell::UnsafeCell;
use vagues::Mer;

/// Une seule instance, un seul fil d'exécution dans la page.
struct Partage<T>(UnsafeCell<T>);
unsafe impl<T> Sync for Partage<T> {}
struct Memoire { etat: Etat, mer: Mer, reglage: [f64; 4] }
static MEM: Partage<Option<Memoire>> = Partage(UnsafeCell::new(None));
fn mem() -> &'static mut Memoire {
    // Sûr ici : WebAssembly sans fils, et chaque fonction exportée rend la main avant la suivante.
    unsafe { (*MEM.0.get()).get_or_insert_with(|| Memoire { etat: Etat::camakau(), mer: Mer::PLATE, reglage: [0.0; 4] }) }
}

#[no_mangle]
pub extern "C" fn adresse_etat() -> *mut Etat { &mut mem().etat }
#[no_mangle]
pub extern "C" fn adresse_mer() -> *mut Mer { &mut mem().mer }
#[no_mangle]
pub extern "C" fn adresse_reglage() -> *const f64 { mem().reglage.as_ptr() }
/// Taille en nombres de l'état et de la mer : l'adaptateur vérifie qu'il parle bien au bon module.
#[no_mangle]
pub extern "C" fn tailles() -> u32 { (std::mem::size_of::<Etat>() / 8 * 1000 + std::mem::size_of::<Mer>() / 8) as u32 }
/// bateau : 0 camakau, 1 pahi, 2 holopuni
#[no_mangle]
pub extern "C" fn avancer(bateau: u32, dt: f64) { let m = mem(); physique::pas(bateau, &mut m.etat, &m.mer, dt); }
#[no_mangle]
pub extern "C" fn regler(bateau: u32, va: f64, beta: f64) { mem().reglage = physique::reglage(bateau, va, beta); }
#[no_mangle]
pub extern "C" fn hauteur_eau(x: f64, z: f64, air: f64) -> f64 { mem().mer.hauteur(x, z, air) }
