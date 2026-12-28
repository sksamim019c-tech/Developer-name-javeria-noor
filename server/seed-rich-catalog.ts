import { db } from './db.ts';

const IMG = {
  kidsFestive: '/src/assets/images/kids_festive_wear_1798371847356.jpg',
  gentsCasual: '/src/assets/images/gents_smart_casual_1798371847291.jpg',
  womensHeels: '/src/assets/images/womens_block_heels_1798371847710.jpg',
  mensLoafers: '/src/assets/images/mens_leather_loafers_1798371849091.jpg',
  accFlatlay: '/src/assets/images/luxury_accessories_flatlay_1798371848900.jpg',
  smartwatchSet: '/src/assets/images/smartwatch_earbuds_studio_1798371848748.jpg',
  pkLawn: '/src/assets/images/pakistani_lawn_pastel_1798370920247.jpg',
  pkFarshi: '/src/assets/images/pakistani_farshi_suit_1798370918819.jpg',
  pkFestive: '/src/assets/images/pakistani_festive_suit_1798367909806.jpg',
  velvet: '/src/assets/images/velvet_wedding_collection_1798367910008.jpg',
  mensKurta: '/src/assets/images/mens_ethnic_kurta_1798367911639.jpg',
  inChikankari: '/src/assets/images/indian_chikankari_kurti_1798370921029.jpg',
  inAnarkali: '/src/assets/images/indian_anarkali_suit_1798367909736.jpg',
  inSaree: '/src/assets/images/indian_designer_saree_1798370919338.jpg',
  wDress: '/src/assets/images/western_dress_editorial_1798370919919.jpg',
  wDenimCoord: '/src/assets/images/western_coord_denim_1798370921451.jpg',
  wBlazer: '/src/assets/images/hero_fashion_lavender_1798366506023.jpg',
  wHoodie: '/src/assets/images/prod_fashion_purple_1798366508023.jpg',
  wHandbag: '/src/assets/images/hero_handbag_rose_1798366507794.jpg',
  wSneakers: '/src/assets/images/hero_sneakers_white_1798366507633.jpg',
  headphones: '/src/assets/images/hero_headphones_purple_1798366505761.jpg',
  lifestyle: '/src/assets/images/prod_lifestyle_essentials_1798366508581.jpg',
};

interface RichProduct {
  sku: string;
  slug: string;
  name: string;
  catSlug: string;
  subCategory: string;
  gender: 'Women' | 'Men' | 'Kids' | 'Unisex';
  tags: string[];
  shortDesc: string;
  description: string;
  origPrice: number;
  price: number;
  rating: number;
  reviewCount: number;
  stock: number;
  colors: { name: string; hex: string }[];
  sizes: string[];
  specs: Record<string, string>;
  imageUrl: string | null;
  imagePosition?: string;
  visualKind: string;
  accent: string;
  bg: string;
  badge?: string | null;
  featured?: number;
  bestseller?: number;
  newArrival?: number;
  offerTerms?: string;
}

const NEW_CATEGORIES = [
  { slug: 'kids-wear', name: 'Kids Wear', icon: 'Smile', desc: 'Festive ethnic sets, everyday cottons, dresses, and comfy footwear for boys & girls.', sort: 5 },
  { slug: 'gents-wear', name: 'Gents Wear', icon: 'Briefcase', desc: 'Tailored linen shirts, smart chinos, polo tees, blazers, and festive men’s kurtas.', sort: 6 },
  { slug: 'shoes-footwear', name: 'Shoes & Footwear', icon: 'Footprints', desc: 'Strappy block heels, embroidered juttis, leather penny loafers, and court sneakers.', sort: 7 },
  { slug: 'accessories', name: 'Accessories', icon: 'Watch', desc: 'Minimalist watches, sunglasses, pearl jewelry, silk scarves, belts, and clutches.', sort: 8 },
];

const RICH_PRODUCTS: RichProduct[] = [
  // ===================== KIDS WEAR (12) =====================
  {
    sku: 'LUX-KID-001', slug: 'pastel-festive-kurta-frock-combo', name: 'Pastel Embroidered Kids Festive Set',
    catSlug: 'kids-wear', subCategory: 'Festive Kids', gender: 'Kids', tags: ['trending', 'festive', 'new'],
    shortDesc: 'Soft cotton embroidered kurta pajama for boys & floral dusty-rose frock for girls.',
    description: 'Crafted from breathable combed cotton mulmul with delicate thread embroidery and soft cotton lining so children stay comfortable through weddings, Eid, and Diwali celebrations.',
    origPrice: 2899, price: 1899, rating: 4.9, reviewCount: 164, stock: 38,
    colors: [{ name: 'Sage & Dusty Rose', hex: '#D8AAB5' }, { name: 'Ivory Gold', hex: '#EAE0CC' }],
    sizes: ['2-3Y', '4-5Y', '6-7Y', '8-9Y', '10-11Y'],
    specs: { Fabric: 'Combed Cotton Mulmul', Fit: 'Comfort Festive', WashCare: 'Gentle Hand Wash', Lining: '100% Soft Cotton' },
    imageUrl: IMG.kidsFestive, imagePosition: 'top', visualKind: 'lawn_suit', accent: '#B88496', bg: '#F7F1F4',
    badge: 'TRENDING', featured: 1, bestseller: 1, newArrival: 1, offerTerms: 'Extra 10% off on first order with WELCOME10.',
  },
  {
    sku: 'LUX-KID-002', slug: 'girls-floral-rose-anarkali-frock', name: 'Girls Dusty Rose Embroidered Frock',
    catSlug: 'kids-wear', subCategory: 'Girls Ethnic', gender: 'Kids', tags: ['festive', 'new'],
    shortDesc: 'Flared festive midi frock with tiny floral zari motifs and soft inner lining.',
    description: 'Lightweight festive frock featuring soft gathered pleats, breathable cotton lining, and gentle ankle-safe embroidered lace hems ideal for family gatherings.',
    origPrice: 2299, price: 1499, rating: 4.8, reviewCount: 112, stock: 29,
    colors: [{ name: 'Dusty Rose', hex: '#D39EB0' }, { name: 'Lavender', hex: '#B9A4DE' }],
    sizes: ['2-3Y', '4-5Y', '6-7Y', '8-9Y'],
    specs: { Fabric: 'Cotton Blend', Closure: 'Concealed Back Zip', Occasion: 'Eid / Wedding / Party' },
    imageUrl: null, visualKind: 'anarkali', accent: '#C68EA1', bg: '#F8F0F3',
    badge: 'NEW', featured: 0, bestseller: 0, newArrival: 1,
  },
  {
    sku: 'LUX-KID-003', slug: 'boys-sage-linen-kurta-pajama', name: 'Boys Sage Embroidered Kurta Pajama',
    catSlug: 'kids-wear', subCategory: 'Boys Ethnic', gender: 'Kids', tags: ['festive', 'bestseller'],
    shortDesc: 'Mandarin-collar cotton kurta with ivory thread placket and relaxed pajama.',
    description: 'Breathable festive kurta pajama tailored for effortless movement during ceremonies and celebrations.',
    origPrice: 2099, price: 1399, rating: 4.7, reviewCount: 98, stock: 42,
    colors: [{ name: 'Sage Mist', hex: '#AEBDA5' }, { name: 'Cream', hex: '#ECE5D6' }],
    sizes: ['2-3Y', '4-5Y', '6-7Y', '8-9Y', '10-12Y'],
    specs: { Fabric: 'Linen-Cotton', Collar: 'Mandarin', Fit: 'Relaxed' },
    imageUrl: null, visualKind: 'kurta_men', accent: '#8FA385', bg: '#F1F5EE',
    badge: 'BESTSELLER', featured: 0, bestseller: 1, newArrival: 0,
  },
  {
    sku: 'LUX-KID-004', slug: 'kids-pastel-cotton-coord-set', name: 'Kids Pastel Summer Co-Ord Set',
    catSlug: 'kids-wear', subCategory: 'Everyday Kids', gender: 'Kids', tags: ['new'],
    shortDesc: 'Ultra-soft two-piece cotton shirt and pull-on shorts for playdates & travel.',
    description: 'Tagless comfort seams and breathable jersey-weave cotton crafted for warm sunny days.',
    origPrice: 1299, price: 899, rating: 4.6, reviewCount: 74, stock: 55,
    colors: [{ name: 'Sky Lilac', hex: '#C2BCE8' }, { name: 'Butter Cream', hex: '#F2E5BA' }],
    sizes: ['2-3Y', '4-5Y', '6-7Y', '8-9Y'],
    specs: { Fabric: '100% Organic Cotton', Care: 'Machine Wash Cold' },
    imageUrl: null, visualKind: 'coord_western', accent: '#8E83C9', bg: '#F2F0FA', newArrival: 1,
  },
  {
    sku: 'LUX-KID-005', slug: 'girls-chikankari-pastel-kurti-set', name: 'Girls Mini Chikankari Kurti Set',
    catSlug: 'kids-wear', subCategory: 'Girls Ethnic', gender: 'Kids', tags: ['festive'],
    shortDesc: 'Lightweight white-on-pastel embroidered kurti paired with soft palazzo.',
    description: 'Gentle everyday ethnic wear with breathable cotton palazzo and elastic comfort waistband.',
    origPrice: 1899, price: 1299, rating: 4.8, reviewCount: 83, stock: 31,
    colors: [{ name: 'Lilac', hex: '#C6B0E3' }, { name: 'Mint', hex: '#B4DACD' }],
    sizes: ['3-4Y', '5-6Y', '7-8Y', '9-10Y'],
    specs: { Fabric: 'Soft Mulmul', Set: '2-Piece Kurti + Palazzo' },
    imageUrl: null, visualKind: 'chikankari', accent: '#9D83C4', bg: '#F4EFFA',
  },
  {
    sku: 'LUX-KID-006', slug: 'boys-denim-jacket-tee-combo', name: 'Boys Classic Wash Denim Jacket',
    catSlug: 'kids-wear', subCategory: 'Boys Western', gender: 'Kids', tags: ['trending'],
    shortDesc: 'Soft stretch-denim trucker jacket built for durable everyday layering.',
    description: 'Easy snap buttons and pre-washed soft interior make this denim jacket a favorite across seasons.',
    origPrice: 2199, price: 1499, rating: 4.7, reviewCount: 62, stock: 26,
    colors: [{ name: 'Vintage Blue', hex: '#6A89B0' }],
    sizes: ['4-5Y', '6-7Y', '8-9Y', '10-12Y'],
    specs: { Fabric: 'Stretch Cotton Denim', Fit: 'Regular' },
    imageUrl: null, visualKind: 'jacket', accent: '#5D7CA3', bg: '#EEF3F9',
  },
  {
    sku: 'LUX-KID-007', slug: 'kids-fleece-lavender-hoodie', name: 'Kids Cozy Fleece Pullover Hoodie',
    catSlug: 'kids-wear', subCategory: 'Kids Winter', gender: 'Kids', tags: ['bestseller'],
    shortDesc: 'Brushed cotton-fleece hoodie with soft kangaroo pocket for cool evenings.',
    description: 'Pill-resistant brushed fleece with ribbed cuffs for cozy warmth without bulk.',
    origPrice: 1599, price: 999, rating: 4.8, reviewCount: 91, stock: 48,
    colors: [{ name: 'Plum', hex: '#6E4C9C' }, { name: 'Charcoal', hex: '#3D3B46' }],
    sizes: ['3-4Y', '5-6Y', '7-8Y', '9-10Y', '11-12Y'],
    specs: { Fabric: '320 GSM Brushed Fleece', Hood: 'Double-Lined' },
    imageUrl: null, visualKind: 'hoodie', accent: '#6E4C9C', bg: '#F2ECF8', bestseller: 1,
  },
  {
    sku: 'LUX-KID-008', slug: 'kids-party-sharara-lavender', name: 'Girls Tiered Festive Sharara Suit',
    catSlug: 'kids-wear', subCategory: 'Girls Ethnic', gender: 'Kids', tags: ['festive', 'premium'],
    shortDesc: 'Peplum kurta with flared gota-trim sharara and lightweight net dupatta.',
    description: 'Festive heirloom look tailored light enough for kids to dance and play comfortably.',
    origPrice: 3299, price: 2199, rating: 4.9, reviewCount: 54, stock: 19,
    colors: [{ name: 'Blush', hex: '#E3AEC0' }, { name: 'Gold Ivory', hex: '#EBDAB6' }],
    sizes: ['4-5Y', '6-7Y', '8-9Y', '10-12Y'],
    specs: { Set: '3-Piece Suit', Lining: 'Cotton Voile' },
    imageUrl: null, visualKind: 'sharara', accent: '#C47E97', bg: '#F9EFF3', badge: 'FESTIVE',
  },
  {
    sku: 'LUX-KID-009', slug: 'boys-crisp-oxford-shirt-chinos', name: 'Boys Oxford Shirt & Chino Set',
    catSlug: 'kids-wear', subCategory: 'Boys Western', gender: 'Kids', tags: ['new'],
    shortDesc: 'Smart-casual breathable oxford button-down paired with adjustable chinos.',
    description: 'Hidden elastic waistband adjuster keeps smart outfits fitting well as kids grow.',
    origPrice: 2399, price: 1649, rating: 4.6, reviewCount: 47, stock: 33,
    colors: [{ name: 'Oatmeal & Navy', hex: '#384664' }],
    sizes: ['2-3Y', '4-5Y', '6-7Y', '8-9Y'],
    specs: { Fabric: 'Cotton Oxford', Waist: 'Adjustable Elastic' },
    imageUrl: null, visualKind: 'oversized_shirt', accent: '#48597D', bg: '#EFF2F8',
  },
  {
    sku: 'LUX-KID-010', slug: 'kids-velcro-court-sneakers', name: 'Kids Easy-Stride Court Sneakers',
    catSlug: 'kids-wear', subCategory: 'Kids Footwear', gender: 'Kids', tags: ['bestseller'],
    shortDesc: 'Cushioned white sneakers with quick hook-and-loop straps and grip outsole.',
    description: 'Lightweight anti-slip sneakers built for school runs, parks, and weekend outings.',
    origPrice: 1799, price: 1199, rating: 4.7, reviewCount: 108, stock: 40,
    colors: [{ name: 'White & Lilac', hex: '#D8CEF0' }],
    sizes: ['UK 10K', 'UK 11K', 'UK 12K', 'UK 13K', 'UK 1', 'UK 2'],
    specs: { Sole: 'Non-Slip TPR', Closure: 'Dual Velcro' },
    imageUrl: null, visualKind: 'sneakers', accent: '#8E7AC4', bg: '#F3F0FA',
  },
  {
    sku: 'LUX-KID-011', slug: 'kids-embroidered-juttis', name: 'Kids Soft-Cushion Festive Juttis',
    catSlug: 'kids-wear', subCategory: 'Kids Footwear', gender: 'Kids', tags: ['festive'],
    shortDesc: 'Blister-free cushioned ethnic juttis matching kurtas, frocks & shararas.',
    description: 'Flexible soft sole with memory foam insole crafted especially for delicate young feet.',
    origPrice: 1199, price: 799, rating: 4.8, reviewCount: 66, stock: 34,
    colors: [{ name: 'Champagne Gold', hex: '#D9BC7E' }],
    sizes: ['UK 10K', 'UK 12K', 'UK 1', 'UK 2', 'UK 3'],
    specs: { Insole: 'Double Cushion', Upper: 'Soft Brocade' },
    imageUrl: null, visualKind: 'sneakers', accent: '#C6A562', bg: '#FAF6EC',
  },
  {
    sku: 'LUX-KID-012', slug: 'kids-pastel-cotton-pajama-pack', name: 'Kids Printed Cotton Sleepwear Set',
    catSlug: 'kids-wear', subCategory: 'Everyday Kids', gender: 'Kids', tags: ['new'],
    shortDesc: 'Airy two-piece long-sleeve cotton pajama set for peaceful sleep.',
    description: 'Gentle azo-free dyes and soft covered elastic waistband ideal for year-round comfort.',
    origPrice: 1199, price: 749, rating: 4.7, reviewCount: 58, stock: 60,
    colors: [{ name: 'Cloud Lavender', hex: '#D5CBEF' }, { name: 'Soft Mint', hex: '#C7E2D8' }],
    sizes: ['2-3Y', '4-5Y', '6-7Y', '8-9Y'],
    specs: { Fabric: '100% Knit Cotton', Care: 'Machine Washable' },
    imageUrl: null, visualKind: 'casual_top', accent: '#9B8DC9', bg: '#F4F1FA',
  },

  // ===================== GENTS WEAR (10) =====================
  {
    sku: 'LUX-GEN-001', slug: 'tailored-oatmeal-linen-shirt-gents', name: 'Tailored Oatmeal Pure Linen Shirt',
    catSlug: 'gents-wear', subCategory: 'Men Shirts', gender: 'Men', tags: ['trending', 'new', 'premium'],
    shortDesc: '100% breathable European flax linen button-down shirt with roll-tab sleeves.',
    description: 'Refined slim-regular cut engineered for effortless summer office, brunch, and resort styling. Pre-washed for immediate softness.',
    origPrice: 3499, price: 2299, rating: 4.9, reviewCount: 215, stock: 44,
    colors: [{ name: 'Oatmeal', hex: '#D8CEBD' }, { name: 'Ivory', hex: '#F0ECE4' }, { name: 'Sage', hex: '#94A696' }],
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    specs: { Fabric: '100% Flax Linen', Fit: 'Tailored Regular', Collar: 'Spread Collar' },
    imageUrl: IMG.gentsCasual, imagePosition: 'top', visualKind: 'oversized_shirt', accent: '#9D8E78', bg: '#F6F3EE',
    badge: 'TRENDING', featured: 1, bestseller: 1, newArrival: 1, offerTerms: 'Use LUXORA20 for 20% off orders above ₹1,999.',
  },
  {
    sku: 'LUX-GEN-002', slug: 'slim-stretch-stone-chinos-men', name: 'Men Slim-Fit Stretch Stone Chinos',
    catSlug: 'gents-wear', subCategory: 'Men Trousers', gender: 'Men', tags: ['bestseller'],
    shortDesc: '2% elastane twill chinos that keep their crisp crease from desk to dinner.',
    description: 'Clean front styling with reinforced pocket bags, YKK zip fly, and soft peach-finish cotton twill.',
    origPrice: 2899, price: 1899, rating: 4.7, reviewCount: 173, stock: 51,
    colors: [{ name: 'Stone Beige', hex: '#CEC4B2' }, { name: 'Navy', hex: '#28344E' }, { name: 'Charcoal', hex: '#38383E' }],
    sizes: ['30', '32', '34', '36', '38'],
    specs: { Fabric: '98% Cotton, 2% Elastane', Fit: 'Slim Tapered' },
    imageUrl: null, visualKind: 'denim', accent: '#8E8473', bg: '#F5F2EC', bestseller: 1,
  },
  {
    sku: 'LUX-GEN-003', slug: 'men-ivory-raw-silk-kurta-set', name: 'Men Ivory Festive Kurta & Churidar',
    catSlug: 'gents-wear', subCategory: 'Men Ethnic', gender: 'Men', tags: ['festive', 'premium'],
    shortDesc: 'Hand-loomed textured silk-blend kurta with subtle antique button placket.',
    description: 'Tailored silhouette designed for weddings, nikkah, Eid, and festive evenings with crisp collar structure.',
    origPrice: 4999, price: 3299, rating: 4.8, reviewCount: 144, stock: 26,
    colors: [{ name: 'Ivory Cream', hex: '#ECE4D4' }, { name: 'Emerald', hex: '#28594A' }],
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    specs: { Fabric: 'Raw Silk Blend', Set: 'Kurta + Bottom' },
    imageUrl: IMG.mensKurta, imagePosition: 'top', visualKind: 'kurta_men', accent: '#8D7D67', bg: '#F6F2EC',
    badge: 'FESTIVE', featured: 1,
  },
  {
    sku: 'LUX-GEN-004', slug: 'men-mercerized-cotton-polo-plum', name: 'Men Mercerized Pique Polo Shirt',
    catSlug: 'gents-wear', subCategory: 'Men T-Shirts', gender: 'Men', tags: ['bestseller', 'new'],
    shortDesc: 'Silky-smooth double-mercerized cotton polo that resists fading and pilling.',
    description: 'Breathable honeycomb pique with tailored sleeve cuffs and subtle mother-of-pearl buttons.',
    origPrice: 1999, price: 1299, rating: 4.6, reviewCount: 132, stock: 64,
    colors: [{ name: 'Dusty Plum', hex: '#694F8C' }, { name: 'Off White', hex: '#F2F0EC' }, { name: 'Forest', hex: '#2E5447' }],
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    specs: { Fabric: '220 GSM Mercerized Cotton', Fit: 'Athletic Tailored' },
    imageUrl: null, visualKind: 'polo', accent: '#694F8C', bg: '#F2EEF8',
  },
  {
    sku: 'LUX-GEN-005', slug: 'men-italian-linen-navy-blazer', name: 'Men Unstructured Linen Blend Blazer',
    catSlug: 'gents-wear', subCategory: 'Men Blazers', gender: 'Men', tags: ['premium'],
    shortDesc: 'Lightweight half-lined blazer ideal for smart dinners and travel.',
    description: 'Soft natural shoulders, horn buttons, and internal passport pocket engineered for effortless comfort.',
    origPrice: 7999, price: 5499, rating: 4.8, reviewCount: 68, stock: 18,
    colors: [{ name: 'Deep Indigo', hex: '#2B3554' }, { name: 'Sand', hex: '#C7B89F' }],
    sizes: ['38', '40', '42', '44'],
    specs: { Fabric: 'Linen-Wool Blend', Lining: 'Half-Lined Breathable' },
    imageUrl: null, visualKind: 'blazer', accent: '#364369', bg: '#EFF1F8', badge: 'PREMIUM',
  },
  {
    sku: 'LUX-GEN-006', slug: 'men-indigo-selvedge-straight-jeans', name: 'Men Comfort-Stretch Indigo Jeans',
    catSlug: 'gents-wear', subCategory: 'Men Jeans', gender: 'Men', tags: ['bestseller'],
    shortDesc: 'Classic mid-rise straight denim woven with subtle comfort stretch.',
    description: 'Durable 12 oz indigo denim finished with antique copper rivets and clean whisker-free rinse.',
    origPrice: 3299, price: 2099, rating: 4.7, reviewCount: 189, stock: 47,
    colors: [{ name: 'Deep Indigo', hex: '#2E405E' }, { name: 'Washed Black', hex: '#2D2E32' }],
    sizes: ['30', '32', '34', '36', '38'],
    specs: { Fabric: '12 oz Stretch Denim', Rise: 'Mid Rise' },
    imageUrl: null, visualKind: 'denim', accent: '#3B4E6E', bg: '#EEF1F6',
  },
  {
    sku: 'LUX-GEN-007', slug: 'men-crisp-white-oxford-shirt', name: 'Men Classic Non-Iron Oxford Shirt',
    catSlug: 'gents-wear', subCategory: 'Men Shirts', gender: 'Men', tags: ['bestseller'],
    shortDesc: 'Sharp breathable button-down oxford shirt engineered for busy workdays.',
    description: 'Soft wrinkle-resistant finish keeps you looking freshly pressed from morning commute to evening.',
    origPrice: 2499, price: 1599, rating: 4.6, reviewCount: 156, stock: 58,
    colors: [{ name: 'Crisp White', hex: '#F7F7F7' }, { name: 'Ice Blue', hex: '#CBDCEE' }],
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    specs: { Fabric: '100% Cotton Oxford', Fit: 'Slim Fit' },
    imageUrl: null, visualKind: 'oversized_shirt', accent: '#6C84A3', bg: '#F0F4F9',
  },
  {
    sku: 'LUX-GEN-008', slug: 'men-suede-bomber-jacket-charcoal', name: 'Men Minimalist Faux-Suede Jacket',
    catSlug: 'gents-wear', subCategory: 'Men Jackets', gender: 'Men', tags: ['new', 'premium'],
    shortDesc: 'Velvety matte bomber jacket with brushed silver zip and satin lining.',
    description: 'Versatile transitional outerwear tailored with ribbed hem and dual interior utility pockets.',
    origPrice: 4999, price: 3499, rating: 4.8, reviewCount: 79, stock: 24,
    colors: [{ name: 'Espresso', hex: '#4D3B32' }, { name: 'Slate', hex: '#494B54' }],
    sizes: ['M', 'L', 'XL', 'XXL'],
    specs: { Shell: 'Micro Faux-Suede', Lining: 'Soft Satin' },
    imageUrl: null, visualKind: 'jacket', accent: '#5D4B41', bg: '#F4F1EF',
  },
  {
    sku: 'LUX-GEN-009', slug: 'men-nehru-jacquard-waistcoat-set', name: 'Men Jacquard Nehru Jacket Set',
    catSlug: 'gents-wear', subCategory: 'Men Ethnic', gender: 'Men', tags: ['festive'],
    shortDesc: 'Structured sleeveless Bandi waistcoat layered over a matching cotton kurta.',
    description: 'Sharp tailored waist seam and pocket square loop make it wedding-ready in seconds.',
    origPrice: 4599, price: 3199, rating: 4.8, reviewCount: 93, stock: 22,
    colors: [{ name: 'Muted Gold', hex: '#C6AF7B' }, { name: 'Midnight Plum', hex: '#3A284C' }],
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    specs: { Set: 'Waistcoat + Kurta + Pajama' },
    imageUrl: null, visualKind: 'kurta_men', accent: '#A8915E', bg: '#F8F4EB',
  },
  {
    sku: 'LUX-GEN-010', slug: 'men-heavyweight-boxy-tee-pack', name: 'Men Heavyweight Supima Tee (2-Pack)',
    catSlug: 'gents-wear', subCategory: 'Men T-Shirts', gender: 'Men', tags: ['new'],
    shortDesc: 'Thick 260 GSM drape-friendly crew tees in timeless black & oatmeal.',
    description: 'Pre-shrunk long-staple cotton collar stays flat wash after wash.',
    origPrice: 2199, price: 1499, rating: 4.7, reviewCount: 118, stock: 72,
    colors: [{ name: 'Black & Oatmeal', hex: '#28282B' }],
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    specs: { Fabric: '260 GSM Combed Cotton', Pack: '2 Tees' },
    imageUrl: null, visualKind: 'polo', accent: '#3F3D47', bg: '#F3F2F5',
  },

  // ===================== SHOES & FOOTWEAR (10) =====================
  {
    sku: 'LUX-SHO-001', slug: 'dusty-rose-strappy-block-heels', name: 'Dusty Rose Strappy Block Heels',
    catSlug: 'shoes-footwear', subCategory: 'Women Heels', gender: 'Women', tags: ['trending', 'new', 'festive'],
    shortDesc: 'Cushioned 2.5" sculpted leather block heels with champagne-gold buckles.',
    description: 'Designed for effortless stability from daytime brunches to wedding receptions with padded memory-foam footbeds and soft anti-blister ankle straps.',
    origPrice: 3699, price: 2499, rating: 4.9, reviewCount: 204, stock: 34,
    colors: [{ name: 'Dusty Rose & Gold', hex: '#C28E91' }, { name: 'Champagne', hex: '#D8C29C' }],
    sizes: ['UK 4', 'UK 5', 'UK 6', 'UK 7', 'UK 8'],
    specs: { HeelHeight: '2.5 inches', Insole: 'Memory Foam', Upper: 'Soft Matte Vegan Leather' },
    imageUrl: IMG.womensHeels, imagePosition: 'center', visualKind: 'sneakers', accent: '#B37C80', bg: '#F8F2F3',
    badge: 'TRENDING', featured: 1, bestseller: 1, newArrival: 1, offerTerms: 'Free shipping in India above ₹999.',
  },
  {
    sku: 'LUX-SHO-002', slug: 'cognac-suede-penny-loafers-men', name: 'Cognac Suede Leather Penny Loafers',
    catSlug: 'shoes-footwear', subCategory: 'Men Formal Shoes', gender: 'Men', tags: ['trending', 'premium', 'bestseller'],
    shortDesc: 'Hand-stitched suede & leather penny loafers with cushioned arch support.',
    description: 'Timeless slip-on silhouette crafted with soft breathable leather lining, Blake-stitched welt detailing, and flexible rubber-tipped outsoles for grip.',
    origPrice: 5499, price: 3799, rating: 4.9, reviewCount: 168, stock: 29,
    colors: [{ name: 'Cognac Tan', hex: '#9D6234' }, { name: 'Espresso', hex: '#4A3122' }],
    sizes: ['UK 7', 'UK 8', 'UK 9', 'UK 10', 'UK 11'],
    specs: { Upper: 'Premium Suede & Calf Finish', Construction: 'Stitched Welt', Lining: 'Breathable Leather' },
    imageUrl: IMG.mensLoafers, imagePosition: 'center', visualKind: 'sneakers', accent: '#9D6234', bg: '#F7F3EE',
    badge: 'BESTSELLER', featured: 1, bestseller: 1, newArrival: 0,
  },
  {
    sku: 'LUX-SHO-003', slug: 'handcrafted-zari-bridal-juttis', name: 'Handcrafted Pearl & Zari Juttis',
    catSlug: 'shoes-footwear', subCategory: 'Ethnic Footwear', gender: 'Women', tags: ['festive'],
    shortDesc: 'Double-cushioned ethnic Punjabi juttis pairing beautifully with suits & sarees.',
    description: 'Hand-embellished pearl and gold dabka detailing finished on soft no-bite leather insoles.',
    origPrice: 2499, price: 1699, rating: 4.8, reviewCount: 147, stock: 31,
    colors: [{ name: 'Ivory Gold', hex: '#E4D2A7' }, { name: 'Blush Rose', hex: '#DDAEB8' }],
    sizes: ['UK 4', 'UK 5', 'UK 6', 'UK 7', 'UK 8'],
    specs: { Craft: 'Hand-Embroidered', Sole: 'Cushioned Leather' },
    imageUrl: null, visualKind: 'sneakers', accent: '#C6AC71', bg: '#F9F5EB',
  },
  {
    sku: 'LUX-SHO-004', slug: 'minimal-white-leather-court-shoes', name: 'Minimal Leather Court Sneakers',
    catSlug: 'shoes-footwear', subCategory: 'Unisex Sneakers', gender: 'Unisex', tags: ['bestseller'],
    shortDesc: 'Low-profile clean white sneakers with Ortholite-feel padded footbed.',
    description: 'Goes effortlessly with denim, dresses, chinos, or co-ord sets for crisp everyday style.',
    origPrice: 3999, price: 2599, rating: 4.8, reviewCount: 289, stock: 54,
    colors: [{ name: 'Pure White', hex: '#F4F4F6' }, { name: 'Chalk & Lavender', hex: '#CFC6E5' }],
    sizes: ['UK 5', 'UK 6', 'UK 7', 'UK 8', 'UK 9', 'UK 10'],
    specs: { Sole: 'Cupsole Rubber', Upper: 'Easy-Wipe Leather' },
    imageUrl: IMG.wSneakers, imagePosition: 'center', visualKind: 'sneakers', accent: '#6B6380', bg: '#F5F4F8',
  },
  {
    sku: 'LUX-SHO-005', slug: 'women-pointed-toe-ballet-flats', name: 'Pointed-Toe Quilted Ballet Flats',
    catSlug: 'shoes-footwear', subCategory: 'Women Flats', gender: 'Women', tags: ['new'],
    shortDesc: 'Featherlight office-to-dinner flats with pillowy heel counter.',
    description: 'Zero-break-in flexible outsole that folds neatly into travel bags.',
    origPrice: 2299, price: 1499, rating: 4.6, reviewCount: 84, stock: 36,
    colors: [{ name: 'Nude Blush', hex: '#DFC0B6' }, { name: 'Classic Black', hex: '#262529' }],
    sizes: ['UK 4', 'UK 5', 'UK 6', 'UK 7', 'UK 8'],
    specs: { Heel: 'Flat 0.5"', Padding: 'Dual-Layer Foam' },
    imageUrl: null, visualKind: 'sneakers', accent: '#BA9488', bg: '#F8F2F0',
  },
  {
    sku: 'LUX-SHO-006', slug: 'men-handcrafted-peshawari-sandals', name: 'Heritage Leather Peshawari Chappal',
    catSlug: 'shoes-footwear', subCategory: 'Men Ethnic Footwear', gender: 'Men', tags: ['festive'],
    shortDesc: 'Traditional wide-strap ethnic leather sandals crafted for all-day festive wear.',
    description: 'Durable stitched sole pairs naturally with Pakistani & Indian kurtas and shalwar kameez.',
    origPrice: 2999, price: 1999, rating: 4.7, reviewCount: 112, stock: 27,
    colors: [{ name: 'Dark Tan', hex: '#7A4F2B' }, { name: 'Jet Black', hex: '#242325' }],
    sizes: ['UK 7', 'UK 8', 'UK 9', 'UK 10', 'UK 11'],
    specs: { Upper: 'Full-Grain Leather', Outsole: 'High-Grip Tyre Sole' },
    imageUrl: null, visualKind: 'sneakers', accent: '#7A4F2B', bg: '#F6F1EC',
  },
  {
    sku: 'LUX-SHO-007', slug: 'women-suede-chelsea-ankle-boots', name: 'Suede Chelsea Ankle Boots',
    catSlug: 'shoes-footwear', subCategory: 'Women Boots', gender: 'Women', tags: ['premium'],
    shortDesc: 'Sleek pull-on ankle boots with elastic side gussets and low stacked heel.',
    description: 'Weather-treated soft suede built for cool evenings and structured denim silhouettes.',
    origPrice: 4499, price: 3199, rating: 4.8, reviewCount: 63, stock: 19,
    colors: [{ name: 'Taupe', hex: '#8F7F75' }, { name: 'Noir', hex: '#252429' }],
    sizes: ['UK 4', 'UK 5', 'UK 6', 'UK 7', 'UK 8'],
    specs: { Shaft: 'Ankle Height', Heel: '1.75" Stacked' },
    imageUrl: null, visualKind: 'sneakers', accent: '#7A6C63', bg: '#F4F1EF',
  },
  {
    sku: 'LUX-SHO-008', slug: 'men-knit-slip-on-runners', name: 'AeroMesh Comfort Running Shoes',
    catSlug: 'shoes-footwear', subCategory: 'Sports Shoes', gender: 'Unisex', tags: ['bestseller', 'new'],
    shortDesc: 'Breathable engineered-knit runners with responsive bounce midsole.',
    description: 'Lightweight everyday walking, gym, and jogging sneakers with heel-lock collar.',
    origPrice: 3499, price: 2199, rating: 4.6, reviewCount: 158, stock: 45,
    colors: [{ name: 'Slate & Lilac', hex: '#6F6887' }, { name: 'Triple Black', hex: '#262629' }],
    sizes: ['UK 6', 'UK 7', 'UK 8', 'UK 9', 'UK 10', 'UK 11'],
    specs: { Weight: '245g per shoe', Midsole: 'Dual-Density EVA' },
    imageUrl: null, visualKind: 'sneakers', accent: '#625C78', bg: '#F1F0F5',
  },
  {
    sku: 'LUX-SHO-009', slug: 'women-minimal-mules-ivory', name: 'Ivory Woven Kitten-Heel Mules',
    catSlug: 'shoes-footwear', subCategory: 'Women Heels', gender: 'Women', tags: ['new'],
    shortDesc: 'Chic slip-on woven straps perched on a comfortable 1.5" kitten heel.',
    description: 'Pairs seamlessly with tailored trousers, midi dresses, and summer lawn suits.',
    origPrice: 2899, price: 1999, rating: 4.7, reviewCount: 72, stock: 25,
    colors: [{ name: 'Cream Ivory', hex: '#ECE6DA' }],
    sizes: ['UK 4', 'UK 5', 'UK 6', 'UK 7', 'UK 8'],
    specs: { Heel: '1.5" Kitten', Style: 'Slip-On' },
    imageUrl: null, visualKind: 'sneakers', accent: '#B3A892', bg: '#F7F5F0',
  },
  {
    sku: 'LUX-SHO-010', slug: 'men-cap-toe-leather-oxford', name: 'Classic Cap-Toe Leather Oxfords',
    catSlug: 'shoes-footwear', subCategory: 'Men Formal Shoes', gender: 'Men', tags: ['premium'],
    shortDesc: 'Sharp formal dress shoes crafted for weddings, interviews, and boardrooms.',
    description: 'Rich hand-burnished finish with cushioned heel pad for full-day event comfort.',
    origPrice: 5999, price: 4299, rating: 4.8, reviewCount: 94, stock: 21,
    colors: [{ name: 'Jet Black', hex: '#222226' }, { name: 'Oxblood', hex: '#5A2A2D' }],
    sizes: ['UK 7', 'UK 8', 'UK 9', 'UK 10', 'UK 11'],
    specs: { Closure: 'Waxed Laces', Style: 'Cap-Toe Oxford' },
    imageUrl: null, visualKind: 'sneakers', accent: '#36363C', bg: '#F1F1F4',
  },

  // ===================== ACCESSORIES (10) =====================
  {
    sku: 'LUX-ACC-001', slug: 'champagne-gold-watch-jewelry-edit', name: 'Champagne Gold Mesh Watch & Pearl Set',
    catSlug: 'accessories', subCategory: 'Watches & Jewelry', gender: 'Women', tags: ['trending', 'premium', 'new'],
    shortDesc: 'Ultra-slim Milanese mesh wristwatch paired with pearl drops, sunglasses & silk scarf edit.',
    description: 'Curated editorial gift set uniting timeless champagne-gold craftsmanship with versatile everyday elegance — ideal for gifting or upgrading your wardrobe capsule.',
    origPrice: 4999, price: 3299, rating: 4.9, reviewCount: 196, stock: 28,
    colors: [{ name: 'Champagne Gold', hex: '#D8C08A' }, { name: 'Rose Gold', hex: '#D6A49B' }],
    sizes: ['One Size'],
    specs: { Dial: '34mm Minimalist Quartz', WaterResist: '3 ATM Splash-Proof', GiftBox: 'LUXORA Velvet Box' },
    imageUrl: IMG.accFlatlay, imagePosition: 'center', visualKind: 'accessory', accent: '#C6A868', bg: '#F6F4FA',
    badge: 'TRENDING', featured: 1, bestseller: 1, newArrival: 1, offerTerms: 'Includes complimentary gift packaging.',
  },
  {
    sku: 'LUX-ACC-002', slug: 'tortoiseshell-polarized-cateye', name: 'Tortoiseshell Polarized Cat-Eye Shades',
    catSlug: 'accessories', subCategory: 'Sunglasses', gender: 'Women', tags: ['bestseller'],
    shortDesc: 'UV400 polarized lenses framed in lightweight hand-polished Italian acetate.',
    description: 'Flattering sculpted cat-eye profile with sturdy spring hinges and protective vegan leather case.',
    origPrice: 2499, price: 1599, rating: 4.8, reviewCount: 137, stock: 44,
    colors: [{ name: 'Tortoiseshell', hex: '#6E4B32' }, { name: 'Obsidian', hex: '#232226' }],
    sizes: ['Standard'],
    specs: { Protection: 'UV400 Polarized', Material: 'Cellulose Acetate' },
    imageUrl: null, visualKind: 'accessory', accent: '#6E4B32', bg: '#F5F1ED',
  },
  {
    sku: 'LUX-ACC-003', slug: 'muted-lilac-pure-silk-scarf', name: 'Muted Lilac Pure Mulberry Silk Scarf',
    catSlug: 'accessories', subCategory: 'Scarves & Stoles', gender: 'Women', tags: ['new'],
    shortDesc: 'Luminous 90x90 cm silk twill square scarf for handbags, hair, or neck styling.',
    description: 'Hand-rolled edges and cool soft sheen complement both western blazers and ethnic kurtas.',
    origPrice: 2199, price: 1399, rating: 4.8, reviewCount: 82, stock: 37,
    colors: [{ name: 'Muted Lilac', hex: '#B9A4CF' }, { name: 'Dusty Rose', hex: '#D6A9B5' }],
    sizes: ['90 x 90 cm'],
    specs: { Material: '100% Silk Twill', Edge: 'Hand-Rolled' },
    imageUrl: null, visualKind: 'accessory', accent: '#9B82B8', bg: '#F4EFFA',
  },
  {
    sku: 'LUX-ACC-004', slug: 'freshwater-pearl-drop-earrings', name: 'Freshwater Pearl Gold Drop Earrings',
    catSlug: 'accessories', subCategory: 'Jewelry', gender: 'Women', tags: ['festive', 'bestseller'],
    shortDesc: 'Hypoallergenic 18K gold-plated delicate chains holding genuine pearl drops.',
    description: 'Featherlight sway crafted for sensitive ears, pairing naturally with sarees and party gowns.',
    origPrice: 1799, price: 1099, rating: 4.9, reviewCount: 162, stock: 50,
    colors: [{ name: 'Gold & Pearl', hex: '#DFC58A' }],
    sizes: ['Standard'],
    specs: { Metal: '18K Gold Vermeil', Stone: 'Freshwater Pearl' },
    imageUrl: null, visualKind: 'accessory', accent: '#CCB172', bg: '#F9F5EB',
  },
  {
    sku: 'LUX-ACC-005', slug: 'rose-structured-evening-clutch', name: 'Rosé Embossed Evening Clutch Bag',
    catSlug: 'accessories', subCategory: 'Clutches & Bags', gender: 'Women', tags: ['festive', 'premium'],
    shortDesc: 'Compact wedding & dinner clutch with detachable gold chain strap.',
    description: 'Fits flagship smartphones, cards, and lip color neatly inside a soft suede-lined interior.',
    origPrice: 2999, price: 1999, rating: 4.8, reviewCount: 95, stock: 26,
    colors: [{ name: 'Dusty Rosé', hex: '#C27A8B' }, { name: 'Champagne', hex: '#D9C29B' }],
    sizes: ['One Size'],
    specs: { Strap: 'Detachable Chain', Lining: 'Micro-Suede' },
    imageUrl: null, visualKind: 'handbag', accent: '#B66E80', bg: '#F8EFF2',
  },
  {
    sku: 'LUX-ACC-006', slug: 'reversible-leather-belt-men', name: 'Men Reversible Full-Grain Leather Belt',
    catSlug: 'accessories', subCategory: 'Belts & Wallets', gender: 'Men', tags: ['bestseller'],
    shortDesc: 'Two belts in one — flip smoothly between classic black and rich espresso tan.',
    description: 'Brushed gunmetal rotating buckle with crisp edge painting and gift box presentation.',
    origPrice: 1899, price: 1199, rating: 4.7, reviewCount: 141, stock: 52,
    colors: [{ name: 'Black / Tan', hex: '#4B3629' }],
    sizes: ['32', '34', '36', '38', '40'],
    specs: { Width: '35mm', Buckle: 'Rotating Gunmetal' },
    imageUrl: null, visualKind: 'accessory', accent: '#5A4131', bg: '#F4F0EC',
  },
  {
    sku: 'LUX-ACC-007', slug: 'slim-rfid-bifold-leather-wallet', name: 'RFID-Protected Slim Leather Wallet',
    catSlug: 'accessories', subCategory: 'Belts & Wallets', gender: 'Men', tags: ['new'],
    shortDesc: 'Pocket-friendly full-grain bifold holding 8 cards, cash, and ID securely.',
    description: 'Built-in RFID shielding layer protects contactless cards without adding bulk.',
    origPrice: 1699, price: 1099, rating: 4.8, reviewCount: 124, stock: 49,
    colors: [{ name: 'Espresso', hex: '#473429' }, { name: 'Midnight', hex: '#262730' }],
    sizes: ['Standard'],
    specs: { Slots: '8 Cards + 2 Cash', Shielding: 'RFID Blocking' },
    imageUrl: null, visualKind: 'accessory', accent: '#4D382D', bg: '#F3EFEC',
  },
  {
    sku: 'LUX-ACC-008', slug: 'kundan-festive-bangles-set', name: 'Kundan & Pearl Festive Bangles (Set of 6)',
    catSlug: 'accessories', subCategory: 'Jewelry', gender: 'Women', tags: ['festive'],
    shortDesc: 'Tarnish-resistant gold-tone bangles adorned with ivory pearls for weddings.',
    description: 'Pairs gracefully with Pakistani bridal velvet suits, Indian sarees, and Anarkali sets.',
    origPrice: 2299, price: 1499, rating: 4.8, reviewCount: 109, stock: 33,
    colors: [{ name: 'Antique Gold', hex: '#D1B36E' }],
    sizes: ['2.4', '2.6', '2.8'],
    specs: { Pieces: '6 Bangles', Finish: 'Antique Matte Gold' },
    imageUrl: null, visualKind: 'accessory', accent: '#C6A65C', bg: '#F9F5EB',
  },
  {
    sku: 'LUX-ACC-009', slug: 'structured-laptop-tote-bag-plum', name: 'Minimalist Structured Work Tote Bag',
    catSlug: 'accessories', subCategory: 'Handbags', gender: 'Women', tags: ['bestseller'],
    shortDesc: 'Spacious daily tote fitting a 14" laptop with zippered center organizer.',
    description: 'Stain-resistant pebbled vegan leather with reinforced handles and protective metal feet.',
    origPrice: 3899, price: 2599, rating: 4.8, reviewCount: 118, stock: 30,
    colors: [{ name: 'Deep Plum', hex: '#5D3C7A' }, { name: 'Taupe', hex: '#9D8E84' }],
    sizes: ['Fits 14" Laptop'],
    specs: { Dimensions: '38 x 28 x 13 cm', Pockets: '4 Interior + Zip' },
    imageUrl: null, visualKind: 'handbag', accent: '#5D3C7A', bg: '#F3EEF8',
  },
  {
    sku: 'LUX-ACC-010', slug: 'unisex-titanium-minimal-watch', name: 'Slate Minimalist Chronograph Watch',
    catSlug: 'accessories', subCategory: 'Watches & Jewelry', gender: 'Unisex', tags: ['premium'],
    shortDesc: 'Sapphire-coated glass face with brushed stainless steel link bracelet.',
    description: 'Balanced 40mm unisex case engineered for reliable daily timekeeping and crisp formal wear.',
    origPrice: 6499, price: 4499, rating: 4.9, reviewCount: 87, stock: 21,
    colors: [{ name: 'Brushed Silver', hex: '#A5A7B0' }, { name: 'Matte Black', hex: '#28282D' }],
    sizes: ['40mm'],
    specs: { Movement: 'Japanese Quartz', WaterResist: '5 ATM' },
    imageUrl: null, visualKind: 'accessory', accent: '#6B6E7D', bg: '#F1F2F6',
  },
];

export function seedRichCatalog() {
  const insertCat = db.prepare(
    `INSERT OR IGNORE INTO categories (slug, name, icon, description, sort_order) VALUES (?, ?, ?, ?, ?)`
  );
  const updateCatOrder = db.prepare(`UPDATE categories SET sort_order = ? WHERE slug = ?`);
  const getCatId = db.prepare(`SELECT id FROM categories WHERE slug = ?`);
  const findExisting = db.prepare(`SELECT id FROM products WHERE sku = ?`);
  const insertProd = db.prepare(
    `INSERT INTO products (
      sku, slug, name, category_id, sub_category, gender, collection_tags_json,
      short_description, description, original_price, price, discount_percent,
      rating, review_count, stock, colors_json, sizes_json, specs_json,
      image_url, image_position, visual_kind, visual_accent, visual_bg,
      badge, is_featured, is_bestseller, is_new_arrival,
      brand, os_type, ram_gb, storage_gb, gallery_json, frames_360_json,
      model_3d_url, is_hidden, offer_terms
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '', '', 0, 0, '[]', '[]', NULL, 0, ?)`
  );

  // Upgrade the smartwatch photo to the new studio shot if it still uses the generic lifestyle bundle photo
  const upgradeSmartwatch = db.prepare(
    `UPDATE products SET image_url = ?, image_position = 'center'
     WHERE name = 'Pulse S2 AMOLED Smartwatch' AND (image_url IS NULL OR image_url = ?)`
  );

  const tx = db.transaction(() => {
    for (const c of NEW_CATEGORIES) {
      insertCat.run(c.slug, c.name, c.icon, c.desc, c.sort);
    }

    // Harmonize clean category row order across all 16 categories
    const orderMap: Record<string, number> = {
      'pakistani-fashion': 1,
      'indian-fashion': 2,
      'western-fashion': 3,
      'mobiles': 4,
      'kids-wear': 5,
      'gents-wear': 6,
      'shoes-footwear': 7,
      'accessories': 8,
      'electronics': 9,
      'fashion': 10,
      'mobile-accessories': 11,
      'home-kitchen': 12,
      'beauty-personal-care': 13,
      'grocery': 14,
      'books-stationery': 15,
      'sports-fitness': 16,
    };
    for (const [slug, ord] of Object.entries(orderMap)) {
      updateCatOrder.run(ord, slug);
    }

    upgradeSmartwatch.run(IMG.smartwatchSet, IMG.lifestyle);

    for (const p of RICH_PRODUCTS) {
      if (findExisting.get(p.sku)) continue;
      const cat = getCatId.get(p.catSlug) as { id: number } | undefined;
      if (!cat) continue;
      const discount = p.origPrice > p.price ? Math.round(((p.origPrice - p.price) / p.origPrice) * 100) : 0;
      insertProd.run(
        p.sku,
        p.slug,
        p.name,
        cat.id,
        p.subCategory,
        p.gender,
        JSON.stringify(p.tags),
        p.shortDesc,
        p.description,
        p.origPrice,
        p.price,
        discount,
        p.rating,
        p.reviewCount,
        p.stock,
        JSON.stringify(p.colors),
        JSON.stringify(p.sizes),
        JSON.stringify(p.specs),
        p.imageUrl,
        p.imagePosition || 'center',
        p.visualKind,
        p.accent,
        p.bg,
        p.badge || null,
        p.featured ? 1 : 0,
        p.bestseller ? 1 : 0,
        p.newArrival ? 1 : 0,
        p.offerTerms || ''
      );
    }
  });

  tx();
}
