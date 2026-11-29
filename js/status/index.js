// ============================================================
// DURUM ETKİLERİ KAYDI (yanma, donma, zehir, şok)
// Her durum dosyası şu alanları kullanabilir:
//   SİM:  apply(sim,tgt,src,opts)->yeniMi, tick(sim,b,s,dt)->devamMı,
//         speedMul(b,s), noPropel(b,s), dmgTakenMul(b,s)
//   GÖRSEL: tint(g,b,s,v)  (topun üstüne, top şeklinde kırpılmış)
//           drawOver(g,b,s,v), onApply(fx,e,sim)
// ============================================================
import yanma from './yanma.js';
import donma from './donma.js';
import zehir from './zehir.js';
import sok from './sok.js';

export const STATUS = { yanma, donma, zehir, sok };
