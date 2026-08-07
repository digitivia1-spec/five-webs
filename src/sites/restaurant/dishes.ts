export type Dish = {
  n: string
  en: string
  ar: string
  bodyEn: string
  bodyAr: string
  priceEn: string
  priceAr: string
  /** the material this dish turns the room into */
  deep: [number, number, number]
  lit: [number, number, number]
  warp: number
  grain: number
}

const rgb = (hex: string): [number, number, number] => [
  parseInt(hex.slice(1, 3), 16) / 255,
  parseInt(hex.slice(3, 5), 16) / 255,
  parseInt(hex.slice(5, 7), 16) / 255,
]

export const DISHES: Dish[] = [
  {
    n: '01',
    en: 'Charred flatbread',
    ar: 'خبز مشوي',
    bodyEn: 'Straight off the wall of the oven, blistered on one side, folded around nothing at all.',
    bodyAr: 'من جدار التنور مباشرة، متفحّم من جهة، يُطوى على لا شيء.',
    priceEn: '18',
    priceAr: '١٨',
    deep: rgb('#2a1408'),
    lit: rgb('#e8a25c'),
    warp: 1.15,
    grain: 0.09,
  },
  {
    n: '02',
    en: 'Burnt aubergine',
    ar: 'باذنجان محروق',
    bodyEn: 'Smoked until the skin gives up, then only tahini, lemon and a lot of salt.',
    bodyAr: 'مدخّن حتى يستسلم قشره، ثم طحينة وليمون وملح كثير، لا أكثر.',
    priceEn: '34',
    priceAr: '٣٤',
    deep: rgb('#151a12'),
    lit: rgb('#9fae7a'),
    warp: 0.72,
    grain: 0.12,
  },
  {
    n: '03',
    en: 'Saffron rice',
    ar: 'أرز بالزعفران',
    bodyEn: 'Two grams of saffron a kilo. You can taste the difference and you can see it from the door.',
    bodyAr: 'غرامان من الزعفران لكل كيلو. تتذوق الفرق، وتراه من الباب.',
    priceEn: '26',
    priceAr: '٢٦',
    deep: rgb('#3a2205'),
    lit: rgb('#f2c14a'),
    warp: 1.55,
    grain: 0.07,
  },
  {
    n: '04',
    en: 'Lamb shoulder',
    ar: 'كتف خروف',
    bodyEn: 'Nine hours at the back of the oven where the fire has already gone quiet.',
    bodyAr: 'تسع ساعات في قاع الفرن حيث هدأت النار.',
    priceEn: '145',
    priceAr: '١٤٥',
    deep: rgb('#2a0c0a'),
    lit: rgb('#c65a3a'),
    warp: 0.95,
    grain: 0.14,
  },
  {
    n: '05',
    en: 'Pickled turnip',
    ar: 'لفت مخلل',
    bodyEn: 'Pink because of one beetroot, sharp because of three weeks. Free with everything.',
    bodyAr: 'وردي بسبب شمندرة واحدة، حادّ بسبب ثلاثة أسابيع. مجاني مع كل شيء.',
    priceEn: '0',
    priceAr: '٠',
    deep: rgb('#2c0f1c'),
    lit: rgb('#e26d8c'),
    warp: 1.9,
    grain: 0.1,
  },
  {
    n: '06',
    en: 'Ashta and honey',
    ar: 'قشطة وعسل',
    bodyEn: 'Cold, thick, barely sweet until the honey arrives on top of it at the table.',
    bodyAr: 'باردة وكثيفة، تكاد لا تحلو حتى يصلها العسل على الطاولة.',
    priceEn: '32',
    priceAr: '٣٢',
    deep: rgb('#1c1710'),
    lit: rgb('#efe0c2'),
    warp: 0.55,
    grain: 0.06,
  },
]

export const RCOPY = {
  en: {
    dir: 'ltr' as const,
    brand: 'Tanoor',
    kicker: 'One oven, one room, forty seats',
    h1a: 'Cooked',
    h1b: 'on fire',
    lede: 'There are no photographs of the food on this page. There is a wall of fire and a list, which is what the room is.',
    menu: 'The list',
    swipe: 'Swipe through it',
    of: 'of',
    price: 'AED',
    book: 'Take a table',
    hours: 'Seven days, 18:00 until the lamb runs out',
    addr: 'Al Mankhool, first floor, no sign',
  },
  ar: {
    dir: 'rtl' as const,
    brand: 'تنّور',
    kicker: 'فرن واحد، غرفة واحدة، أربعون مقعدًا',
    h1a: 'مطبوخ',
    h1b: 'على النار',
    lede: 'لا صور للطعام في هذه الصفحة. هناك جدار من نار وقائمة، وهذا هو المكان.',
    menu: 'القائمة',
    swipe: 'مرّر بين الأطباق',
    of: 'من',
    price: 'درهم',
    book: 'احجز طاولة',
    hours: 'يوميًا من ٦ مساءً حتى ينفد الخروف',
    addr: 'المنخول، الطابق الأول، بلا لافتة',
  },
}
