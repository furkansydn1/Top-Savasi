// Uygulama genel durumu (ekranlar arasında paylaşılan tek nesne)
export const S = {
  be: null,          // arka uç (backend/local.js veya backend/firebase.js)
  me: null,          // { key, name }
  rooms: [],         // son oda listesi
  board: [],         // sıralama listesi
  tab: 'arena',
  profileKey: null,   // sıralamadan açılan profil
  autoOpened: new Set(), // otomatik açılan maçlar (tekrar açılmasın)
};
