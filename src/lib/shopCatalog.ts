export type ShopItem = {
  id: string;
  kind: 'sound' | 'sticker';
  nameKey: string;
  detailKey: string;
  price: number;
  image?: string;
  audio?: string;
  source?: string;
};

export const shopCatalog: ShopItem[] = [
  { id: 'sound-fat7i', kind: 'sound', nameKey: 'soundFat7i', detailKey: 'soundFat7iDetail', price: 15, audio: 'https://www.myinstants.com/media/sounds/fat7i.mp3', source: 'https://www.myinstants.com/en/instant/fat7i-92938/' },
  { id: 'sound-chawali', kind: 'sound', nameKey: 'soundChawali', detailKey: 'soundChawaliDetail', price: 15, audio: 'https://www.myinstants.com/media/sounds/chawali.mp3', source: 'https://www.myinstants.com/en/instant/chawali-90353/' },
  { id: 'sound-na3nou3', kind: 'sound', nameKey: 'soundNa3nou3', detailKey: 'soundNa3nou3Detail', price: 15, audio: 'https://www.myinstants.com/media/sounds/intale9-ya-na3nou3.mp3', source: 'https://www.myinstants.com/en/instant/intale9-ya-na3nou3-58339/' },
  { id: 'sticker-fat7i', kind: 'sticker', nameKey: 'stickerFat7i', detailKey: 'stickerFat7iDetail', price: 1, image: '/stickers/fat7i.png' },
  { id: 'sticker-chawali', kind: 'sticker', nameKey: 'stickerChawali', detailKey: 'stickerChawaliDetail', price: 1, image: '/stickers/chawali.png' },
  { id: 'sticker-na3nou3', kind: 'sticker', nameKey: 'stickerNa3nou3', detailKey: 'stickerNa3nou3Detail', price: 1, image: '/stickers/na3nou3.png' },
];

export const getShopItem = (id: string) => shopCatalog.find((item) => item.id === id);
