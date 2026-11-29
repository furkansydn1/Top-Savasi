// ============================================================
// KARAKTER KAYDI — yeni karakter: dosyasını yaz, buraya import et, ORDER'a ekle,
// anti.js zincirine yerleştir.
// ============================================================
import elektrik from './elektrik.js';
import kalkan from './kalkan.js';
import ates from './ates.js';
import buz from './buz.js';
import ruzgar from './ruzgar.js';
import zehir from './zehir.js';
import vampir from './vampir.js';
import diken from './diken.js';

export const ORDER = ['elektrik', 'kalkan', 'ates', 'buz', 'ruzgar', 'zehir', 'vampir', 'diken'];
export const CHARS = { elektrik, kalkan, ates, buz, ruzgar, zehir, vampir, diken };
export { ANTI, ANTI_WHY, counterOf } from './anti.js';
