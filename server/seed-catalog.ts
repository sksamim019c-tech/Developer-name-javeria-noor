import { db } from './db.ts';

const PHOTO = {
  pakistaniFestive: '/src/assets/images/pakistani_festive_suit_1798367909806.jpg',
  indianAnarkali: '/src/assets/images/indian_anarkali_suit_1798367909736.jpg',
  velvetWedding: '/src/assets/images/velvet_wedding_collection_1798367910008.jpg',
  mensKurta: '/src/assets/images/mens_ethnic_kurta_1798367911639.jpg',
  lavenderBlazer: '/src/assets/images/hero_fashion_lavender_1798366506023.jpg',
  purpleHoodie: '/src/assets/images/prod_fashion_purple_1798366508023.jpg',
  roseHandbag: '/src/assets/images/hero_handbag_rose_1798366507794.jpg',
  whiteSneakers: '/src/assets/images/hero_sneakers_white_1798366507633.jpg',
};

export const FASHION_CATEGORIES = [
  {
    slug: 'pakistani-fashion',
    name: 'Pakistani Fashion',
    icon: 'Crown',
    description: 'Embroidered lawn, farshi salwar, chiffon dupatta sets, velvet festive & wedding couture.',
    sort_order: 1,
  },
  {
    slug: 'indian-fashion',
    name: 'Indian Fashion',
    icon: 'Sparkles',
    description: 'Lucknowi chikankari, silk anarkalis, sharara & gharara sets, designer sarees & ethnic co-ords.',
    sort_order: 2,
  },
  {
    slug: 'western-fashion',
    name: 'Western Fashion',
    icon: 'Shirt',
    description: 'Oversized shirts, tailored denim, dresses, hoodies, jackets, handbags & minimalist sneakers.',
    sort_order: 3,
  },
];

interface PaletteOption {
  name: string;
  hex: string;
  bg: string;
}

const PALETTES: PaletteOption[] = [
  { name: 'Pastel Lavender', hex: '#9D82C9', bg: '#F2EEF9' },
  { name: 'Royal Plum', hex: '#5D3478', bg: '#EFE8F4' },
  { name: 'Dusty Rose', hex: '#C27E8C', bg: '#F6ECEF' },
  { name: 'Ivory Pearl', hex: '#B8A89A', bg: '#F5F1EC' },
  { name: 'Sage Mist', hex: '#6F8F7F', bg: '#EAF1ED' },
  { name: 'Midnight Indigo', hex: '#37316B', bg: '#E9E8F4' },
  { name: 'Emerald Jade', hex: '#2F6F5E', bg: '#E7F1EE' },
  { name: 'Mauve Silk', hex: '#96617C', bg: '#F3EBF0' },
  { name: 'Antique Gold', hex: '#B58E4A', bg: '#F5EFE3' },
  { name: 'Powder Blue', hex: '#6B8AB5', bg: '#EAF0F7' },
  { name: 'Wine Velvet', hex: '#6E2A45', bg: '#F3E7EC' },
  { name: 'Lilac Blush', hex: '#B491C2', bg: '#F3EDF7' },
  { name: 'Charcoal Slate', hex: '#3D384B', bg: '#ECEAEF' },
  { name: 'Sandstone Beige', hex: '#B59B82', bg: '#F4EFEA' },
  { name: 'Deep Teal', hex: '#2B626E', bg: '#E6EFF1' },
];

interface ItemSpec {
  cat: 'pakistani-fashion' | 'indian-fashion' | 'western-fashion';
  sub: string;
  gender: 'Women' | 'Men' | 'Unisex';
  visualKind: string;
  names: string[];
  descBase: string;
  fabric: string;
  basePrice: number;
  discountRange: [number, number];
  sizes: string[];
  tags: string[];
  flagshipPhoto?: string;
  flagshipPosition?: string;
}

const GROUPS: ItemSpec[] = [
  // ================= PAKISTANI FASHION (64 unique products) =================
  {
    cat: 'pakistani-fashion',
    sub: 'Pakistani Designer Suits',
    gender: 'Women',
    visualKind: 'lawn_suit',
    names: [
      'Amina Zari Embroidered Designer Suit',
      'Zoya Organza Panel Designer Suit',
      'Maham Threadwork Lawn Designer Suit',
      'Hira Pastel Resham Designer Suit',
      'Sana Pearl-Edged Designer Suit',
      'Noor Heritage Motif Designer Suit',
    ],
    descBase: 'Signature Pakistani straight-cut silhouette finished with delicate resham embroidery, scalloped hem trim, and sheer matching dupatta.',
    fabric: 'Pure Swiss Lawn & Organza Dupatta',
    basePrice: 4299,
    discountRange: [22, 36],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    tags: ['trending', 'premium'],
    flagshipPhoto: PHOTO.pakistaniFestive,
    flagshipPosition: 'center 15%',
  },
  {
    cat: 'pakistani-fashion',
    sub: 'Pakistani Long Kurtas',
    gender: 'Women',
    visualKind: 'kurta',
    names: [
      'Mehreen Pintuck Long Kurta',
      'Ayesha Schiffli Lace Long Kurta',
      'Kiran Floral Lawn Long Kurta',
      'Fiza Block-Print Long Kurta',
      'Tariq Ivory Embroidered Men Kurta',
      'Zain Midnight Silk Men Kurta',
    ],
    descBase: 'Graceful ankle-grazing Pakistani long kurta designed with breathable weave, intricate placket detail, and relaxed side slits.',
    fabric: 'Combed Pakistani Cotton & Silk Blend',
    basePrice: 2499,
    discountRange: [20, 34],
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    tags: ['new', 'trending'],
    flagshipPhoto: PHOTO.mensKurta,
    flagshipPosition: 'center 14%',
  },
  {
    cat: 'pakistani-fashion',
    sub: 'Pakistani Embroidered Suits',
    gender: 'Women',
    visualKind: 'chikankari',
    names: [
      'Sadia Cutwork Embroidered Suit',
      'Laila Mirror-Trim Embroidered Suit',
      'Mariam Kashmiri Thread Suit',
      'Rubab Floral Jaal Embroidered Suit',
      'Inaya Hand-Knotted Resham Suit',
      'Farah Tilla Border Embroidered Suit',
    ],
    descBase: 'Heirloom-inspired embroidered kameez paired with tailored cigarette trousers and lace-finished border dupatta.',
    fabric: 'Premium Lawn Cotton & Chiffon',
    basePrice: 4699,
    discountRange: [24, 38],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    tags: ['trending', 'bestseller'],
  },
  {
    cat: 'pakistani-fashion',
    sub: 'Farshi Salwar Suits',
    gender: 'Women',
    visualKind: 'farshi',
    names: [
      'Royal Lucknowi Farshi Salwar Suit',
      'Nargis Gotta-Patti Farshi Suit',
      'Gulbahar Pastel Farshi Salwar Set',
      'Sehar Antique Zari Farshi Suit',
      'Mehfil Tissue Border Farshi Set',
      'Zaroon Velvet-Trim Farshi Suit',
    ],
    descBase: 'Flowing viral farshi salwar paired with a short tailored kameez and shimmering organza dupatta for effortless statement movement.',
    fabric: 'Chanderi Silk & Soft Georgette',
    basePrice: 5899,
    discountRange: [20, 35],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    tags: ['trending', 'festive', 'new'],
  },
  {
    cat: 'pakistani-fashion',
    sub: 'Pakistani Lawn Suits',
    gender: 'Women',
    visualKind: 'lawn_suit',
    names: [
      'Breezy Meadow Printed Lawn Suit',
      'Karachi Summer Digital Lawn Suit',
      'Iris Garden Three-Piece Lawn',
      'Dewdrop Pastel Schiffli Lawn Suit',
      'Saffron Blossom Embroidered Lawn',
      'Petal Mist Unstitched-Style Lawn',
    ],
    descBase: 'Ultra-breathable summer lawn crafted for warm climates with colorfast botanical prints and delicate neckline appliqué.',
    fabric: '100% Air-Spun Egyptian Lawn',
    basePrice: 2899,
    discountRange: [25, 42],
    sizes: ['S', 'M', 'L', 'XL'],
    tags: ['bestseller', 'new'],
  },
  {
    cat: 'pakistani-fashion',
    sub: 'Pakistani Three-Piece Sets',
    gender: 'Women',
    visualKind: 'lawn_suit',
    names: [
      'Alizeh Scalloped Three-Piece Set',
      'Minal Organza Collar Three-Piece',
      'Zara Pearl Button Three-Piece Set',
      'Kinza Geometric Jaal Three-Piece',
      'Rania Pastel Lace Three-Piece Set',
      'Hania Festive Woven Three-Piece',
    ],
    descBase: 'Coordinated kameez, straight trouser, and airy embroidered dupatta ready for effortless office-to-gathering styling.',
    fabric: 'Cambric Lawn & Sheer Organza',
    basePrice: 3799,
    discountRange: [22, 35],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    tags: ['bestseller', 'trending'],
  },
  {
    cat: 'pakistani-fashion',
    sub: 'Chiffon Dupatta Sets',
    gender: 'Women',
    visualKind: 'anarkali',
    names: [
      'Shiffa Pure Chiffon Dupatta Set',
      'Falak Starlit Border Chiffon Set',
      'Noorani Embroidered Chiffon Trio',
      'Areeba Crinkle Chiffon Suit Set',
      'Mahira Sequined Chiffon Ensemble',
      'Tania Ombre Chiffon Dupatta Set',
    ],
    descBase: 'Featherlight crinkle chiffon dupatta cascading over a lined straight suit with subtle hand-tacked beadwork.',
    fabric: 'Pure Crinkle Chiffon & Raw Silk',
    basePrice: 4899,
    discountRange: [18, 32],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    tags: ['new', 'festive'],
  },
  {
    cat: 'pakistani-fashion',
    sub: 'Luxury Festive Suits',
    gender: 'Women',
    visualKind: 'velvet_suit',
    names: [
      'Zimal Gold Zari Luxury Festive Suit',
      'Sultana Tissue Jacquard Festive Set',
      'Ayla Hand-Embellished Festive Suit',
      'Dania Raw Silk Festive Ensemble',
      'Eshal Sequined Mirror Festive Suit',
      'Maha Regal Brocade Festive Set',
    ],
    descBase: 'Statement festive couture combining luminous silk-tissue textures with fine dabka and pearl finishing.',
    fabric: 'Korean Raw Silk & Organza',
    basePrice: 7499,
    discountRange: [15, 28],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    tags: ['festive', 'premium'],
  },
  {
    cat: 'pakistani-fashion',
    sub: 'Pakistani Party Wear',
    gender: 'Women',
    visualKind: 'anarkali',
    names: [
      'Sereen Metallic Thread Party Suit',
      'Laiba Cape-Sleeve Party Ensemble',
      'Neha Pleated Flair Party Suit',
      'Qurat Beadwork Evening Suit',
      'Yumna Shimmer Net Party Wear',
    ],
    descBase: 'Evening-ready party wear featuring sheer embellished sleeves, fluid silhouette, and refined metallic accents.',
    fabric: 'Embellished Net & Viscose Lining',
    basePrice: 5499,
    discountRange: [20, 34],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    tags: ['festive', 'trending'],
  },
  {
    cat: 'pakistani-fashion',
    sub: 'Velvet Embroidered Suits',
    gender: 'Women',
    visualKind: 'velvet_suit',
    names: [
      'Royal Plum Micro-Velvet Zardozi Suit',
      'Amna Emerald Velvet Shawl Ensemble',
      'Heer Antique Gold Velvet Kurta Set',
      'Pari Wine Velvet Tilla Suit',
      'Shama Midnight Velvet Bridal Suit',
      'Gohar Lavender-Trim Velvet Set',
    ],
    descBase: 'Plush 9000 micro-velvet tailored with antique zardozi neckline embroidery and coordinating silk trouser.',
    fabric: '9000 Micro Velvet & Silk',
    basePrice: 8499,
    discountRange: [18, 30],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    tags: ['premium', 'festive', 'trending'],
    flagshipPhoto: PHOTO.velvetWedding,
    flagshipPosition: 'center 15%',
  },
  {
    cat: 'pakistani-fashion',
    sub: 'Pakistani Wedding Collection',
    gender: 'Unisex',
    visualKind: 'velvet_suit',
    names: [
      'Walima Silver Tissue Bridal Suit',
      'Nikah Ivory Pearl Peshwas Set',
      'Mehndi Floral Mirror Lehenga Choli',
      'Barat Velvet Groom Sherwani',
      'Shaadi Champagne Embroidered Kurta',
    ],
    descBase: 'Heirloom wedding attire crafted with intricate hand-embroidery, balanced drape, and timeless celebratory radiance.',
    fabric: 'Silk Organza, Tissue & Velvet',
    basePrice: 12999,
    discountRange: [15, 25],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    tags: ['premium', 'festive'],
  },

  // ================= INDIAN FASHION (72 unique products) =================
  {
    cat: 'indian-fashion',
    sub: 'Indian Designer Kurtas',
    gender: 'Unisex',
    visualKind: 'kurta_men',
    names: [
      'Vihaan Jacquard Nehru Kurta',
      'Aarav Pastel Threadwork Men Kurta',
      'Kavya Chanderi Designer Kurta',
      'Meera Pintuck Silk Women Kurta',
      'Rohan Textured Cotton-Linen Kurta',
    ],
    descBase: 'Modern Indian designer kurta blending artisanal weaves with crisp mandarin tailoring for festive and everyday wear.',
    fabric: 'Handloom Cotton-Silk',
    basePrice: 2799,
    discountRange: [22, 36],
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    tags: ['trending', 'bestseller'],
  },
  {
    cat: 'indian-fashion',
    sub: 'Chikankari Kurtis',
    gender: 'Women',
    visualKind: 'chikankari',
    names: [
      'Lucknowi Mulmul Shadow Chikankari',
      'Nawab Bakhiya Hand-Embroidered Kurti',
      'Chandra Ivory Mirror Chikankari',
      'Vaani Pastel Lilac Chikankari',
      'Aashi Georgette Chikankari Tunic',
    ],
    descBase: 'Authentic Lucknowi shadow-work chikankari stitched by skilled artisans on feathery mulmul and breathable georgette.',
    fabric: 'Pure Mulmul Cotton / Georgette',
    basePrice: 1999,
    discountRange: [25, 42],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    tags: ['trending', 'bestseller'],
  },
  {
    cat: 'indian-fashion',
    sub: 'Anarkali Suits',
    gender: 'Women',
    visualKind: 'anarkali',
    names: [
      'Madhuri Silk Mirror Anarkali Suit',
      'Padma Kalidar Cotton Anarkali',
      'Ruhi Tiered Georgette Anarkali',
      'Tara Zari-Border Festive Anarkali',
      'Nandini Pastel Organza Anarkali',
    ],
    descBase: 'Sixteen-panel flared Anarkali flowing into an intricately bordered hem, paired with sheer scalloped dupatta.',
    fabric: 'Chanderi Silk & Viscose Georgette',
    basePrice: 4999,
    discountRange: [20, 35],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    tags: ['trending', 'festive', 'premium'],
    flagshipPhoto: PHOTO.indianAnarkali,
    flagshipPosition: 'center 18%',
  },
  {
    cat: 'indian-fashion',
    sub: 'Straight-Cut Kurta Sets',
    gender: 'Women',
    visualKind: 'kurta',
    names: [
      'Siya Crisp Straight-Cut Kurta Set',
      'Aditi Gota-Trim Straight Set',
      'Prisha Minimal Workday Kurta Set',
      'Kriti Woven Border Straight Set',
      'Diya Festive Silk Straight Set',
    ],
    descBase: 'Clean vertical straight-cut kurta paired with ankle trousers and lightweight printed dupatta for refined polish.',
    fabric: 'Cotton Flex & Modal Silk',
    basePrice: 2599,
    discountRange: [22, 38],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    tags: ['bestseller', 'new'],
  },
  {
    cat: 'indian-fashion',
    sub: 'A-Line Kurtis',
    gender: 'Women',
    visualKind: 'kurta',
    names: [
      'Ira Flared Pocket A-Line Kurti',
      'Nisha Indigo Block A-Line Kurti',
      'Riya Pintuck Pleated A-Line',
      'Tanvi Asymmetric Hem A-Line Kurti',
      'Bela Soft Linen A-Line Kurti',
    ],
    descBase: 'Flattering A-line flare designed with hidden side pockets, breathable fabric drape, and clean minimalist button placket.',
    fabric: 'Breathable Slub Cotton & Linen',
    basePrice: 1499,
    discountRange: [25, 45],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    tags: ['new', 'bestseller'],
  },
  {
    cat: 'indian-fashion',
    sub: 'Cotton Kurtis',
    gender: 'Women',
    visualKind: 'kurta',
    names: [
      'Jaipur Hand-Block Cotton Kurti',
      'Suhani Everyday Mul Cotton Kurti',
      'Koyal Striped Ikat Cotton Kurti',
      'Mona Kantha-Stitch Cotton Kurti',
      'Pari Soft Pastel Cotton Kurti',
    ],
    descBase: 'Daily comfort crafted from skin-friendly Indian combed cotton with artisan prints built to stay vibrant after washes.',
    fabric: '100% Pure Jaipur Cotton',
    basePrice: 1199,
    discountRange: [28, 48],
    sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
    tags: ['bestseller'],
  },
  {
    cat: 'indian-fashion',
    sub: 'Silk Kurtas',
    gender: 'Unisex',
    visualKind: 'kurta_men',
    names: [
      'Kabir Raw Silk Festive Men Kurta',
      'Devansh Tussar Silk Nehru Kurta',
      'Anika Banarasi Brocade Silk Kurta',
      'Saanvi Pure Mulberry Silk Kurta',
      'Arjun Zari-Collar Silk Men Kurta',
    ],
    descBase: 'Lustrous woven silk featuring rich natural sheen, tailored French seams, and breathable inner lining.',
    fabric: 'Tussar & Raw Mulberry Silk',
    basePrice: 3899,
    discountRange: [18, 30],
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    tags: ['festive', 'premium'],
  },
  {
    cat: 'indian-fashion',
    sub: 'Floral Printed Kurtis',
    gender: 'Women',
    visualKind: 'kurta',
    names: [
      'Blossom Vines Floral Printed Kurti',
      'Rosewater Garden Cotton Kurti',
      'Lotus Meadow Digital Print Kurti',
      'Lavender Sprig Everyday Kurti',
      'Peony Pastel Pleat Floral Kurti',
    ],
    descBase: 'Fresh botanical blooms printed cleanly over featherlight viscose-cotton for effortless campus and brunch wear.',
    fabric: 'Viscose Cotton Cambric',
    basePrice: 1349,
    discountRange: [25, 42],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    tags: ['new', 'trending'],
  },
  {
    cat: 'indian-fashion',
    sub: 'Sharara Sets',
    gender: 'Women',
    visualKind: 'sharara',
    names: [
      'Zoya Mirror-Work Festive Sharara Set',
      'Kesar Gota-Patti Pleated Sharara',
      'Mehak Lilac Organza Sharara Set',
      'Heena Georgette Tiered Sharara',
      'Aaliya Sequined Party Sharara Set',
    ],
    descBase: 'Dramatic wide-flared sharara bottoms teamed with a delicate embroidered short kurti and matching bordered dupatta.',
    fabric: 'Faux Georgette & Shimmer Organza',
    basePrice: 4499,
    discountRange: [20, 35],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    tags: ['trending', 'festive'],
  },
  {
    cat: 'indian-fashion',
    sub: 'Gharara Sets',
    gender: 'Women',
    visualKind: 'gharara',
    names: [
      'Awadhi Heritage Velvet Gharara Set',
      'Nazia Gotta-Lace Silk Gharara',
      'Farha Pastel Net Gharara Set',
      'Begum Antique Zari Gharara Trio',
      'Rukaiya Bridal Brocade Gharara',
    ],
    descBase: 'Classic knee-gathered gharara flaring gracefully below gota trim, honoring timeless regal North Indian craftsmanship.',
    fabric: 'Banarasi Silk & Velvet Trim',
    basePrice: 5699,
    discountRange: [18, 32],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    tags: ['festive', 'premium'],
  },
  {
    cat: 'indian-fashion',
    sub: 'Palazzo Sets',
    gender: 'Women',
    visualKind: 'palazzo',
    names: [
      'Naina Embroidered Kurti Palazzo Set',
      'Ritika Crisp Stripe Palazzo Duo',
      'Shruti Foil-Print Festive Palazzo',
      'Palak Scalloped Hem Palazzo Set',
      'Veda Airy Linen Palazzo Ensemble',
    ],
    descBase: 'Ultra-comfortable wide-leg palazzo pants paired with a coordinated long kurta for easy grace from morning to night.',
    fabric: 'Rayon Slub & Cotton Silk',
    basePrice: 2299,
    discountRange: [24, 40],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    tags: ['bestseller', 'new'],
  },
  {
    cat: 'indian-fashion',
    sub: 'Indian Festive Collection',
    gender: 'Women',
    visualKind: 'anarkali',
    names: [
      'Utsav Bandhani Mirror Festive Set',
      'Diwali Tissue Zari Kurta Trio',
      'Kaveri Chanderi Festive Ensemble',
      'Shagun Pearl-Work Festive Suit',
      'Roshni Ombre Gota Festive Dress',
    ],
    descBase: 'Celebratory hues accented with mirror work, subtle gota edges, and shimmering festive dupattas.',
    fabric: 'Chanderi Tissue & Silk Blend',
    basePrice: 5299,
    discountRange: [18, 32],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    tags: ['festive', 'trending'],
  },
  {
    cat: 'indian-fashion',
    sub: 'Designer Sarees',
    gender: 'Women',
    visualKind: 'saree',
    names: [
      'Kanjeevaram Zari Border Silk Saree',
      'Pastel Organza Floral Drape Saree',
      'Banarasi Tissue Weave Heritage Saree',
      'Ready-Pleat Lavender Georgette Saree',
    ],
    descBase: 'Six-yard statement drape accompanied by a tailored unstitched blouse piece with matching woven zari pallu.',
    fabric: 'Pure Silk / Organza / Georgette',
    basePrice: 6499,
    discountRange: [20, 35],
    sizes: ['Free Size (5.5m + Blouse)'],
    tags: ['premium', 'festive', 'trending'],
  },
  {
    cat: 'indian-fashion',
    sub: 'Ethnic Co-Ord Sets',
    gender: 'Women',
    visualKind: 'ethnic_coord',
    names: [
      'Kaftan Embroidered Ethnic Co-Ord',
      'Ikat Woven Tunic & Pant Co-Ord',
      'Mirror-Trim Resort Ethnic Co-Ord',
      'Chanderi Pastel Shirt Co-Ord Set',
    ],
    descBase: 'Modern Indian fusion two-piece matching set balancing contemporary silhouettes with subtle artisan prints.',
    fabric: 'Breathable Linen-Cotton & Chanderi',
    basePrice: 2899,
    discountRange: [22, 38],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    tags: ['new', 'trending'],
  },
  {
    cat: 'indian-fashion',
    sub: 'Wedding Wear',
    gender: 'Unisex',
    visualKind: 'velvet_suit',
    names: [
      'Bridal Velvet Lehenga & Dupatta Set',
      'Sangeet Mirror-Work Indo-Western Gown',
      'Groom Ivory Bandhgala Sherwani Set',
      'Reception Royal Plum Jacket Kurta',
    ],
    descBase: 'Opulent wedding ensembles engineered for luminous photography, balanced weight, and all-evening comfort.',
    fabric: 'Velvet, Raw Silk & Zardozi',
    basePrice: 13999,
    discountRange: [15, 25],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    tags: ['premium', 'festive'],
  },

  // ================= WESTERN FASHION (48 unique products) =================
  {
    cat: 'western-fashion',
    sub: 'Oversized Shirts',
    gender: 'Unisex',
    visualKind: 'oversized_shirt',
    names: [
      'Poplin Relaxed Oversized Shirt',
      'Oxford Stripe Drop-Shoulder Shirt',
      'Washed Linen Boyfriend Shirt',
      'Satin Minimalist Button-Down Shirt',
      'Utility Twill Oversized Overshirt',
    ],
    descBase: 'Crisp architectural collar, dropped shoulder seams, and curved shirttail hem built for effortless layering.',
    fabric: '100% Organic Cotton Poplin / Linen',
    basePrice: 1999,
    discountRange: [22, 38],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    tags: ['trending', 'new'],
  },
  {
    cat: 'western-fashion',
    sub: 'Denim Jeans',
    gender: 'Unisex',
    visualKind: 'denim',
    names: [
      'High-Rise Straight Vintage Denim',
      'Relaxed Wide-Leg Ecru Jeans',
      'Classic Tapered Indigo Men Jeans',
      'Acid-Wash Baggy Street Denim',
      'Comfort-Stretch Slim Charcoal Jeans',
    ],
    descBase: 'Heavyweight 13oz ring-spun denim with antique metal rivets and soft enzyme wash for instant worn-in comfort.',
    fabric: '99% Cotton, 1% Elastane (13oz)',
    basePrice: 2799,
    discountRange: [20, 36],
    sizes: ['28', '30', '32', '34', '36'],
    tags: ['bestseller', 'trending'],
  },
  {
    cat: 'western-fashion',
    sub: 'Premium Dresses',
    gender: 'Women',
    visualKind: 'dress',
    names: [
      'Lavender Wrap Midi Cocktail Dress',
      'Pleated Satin Bias-Cut Slip Dress',
      'Tailored Linen Belted Shirt Dress',
      'Smocked Tiered Prairie Maxi Dress',
      'Sculpted Knit Evening Bodycon Dress',
    ],
    descBase: 'Fluid feminine tailoring that transitions smoothly from daytime cafes to celebratory evening dinners.',
    fabric: 'Crepe Satin & European Linen',
    basePrice: 3699,
    discountRange: [20, 35],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    tags: ['premium', 'new', 'trending'],
  },
  {
    cat: 'western-fashion',
    sub: 'Casual Tops',
    gender: 'Women',
    visualKind: 'casual_top',
    names: [
      'Ribbed Square-Neck Fitted Top',
      'Puff-Sleeve Cotton Poplin Blouse',
      'Minimalist Drape Halter Knit Top',
      'Ruched Soft Jersey Everyday Top',
      'Broderie Anglaise Cropped Blouse',
    ],
    descBase: 'Everyday wardrobe foundations spun from breathable cotton rib and delicate eyelet weaves.',
    fabric: 'Supima Cotton & Ribbed Modal',
    basePrice: 1299,
    discountRange: [25, 42],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    tags: ['bestseller'],
  },
  {
    cat: 'western-fashion',
    sub: 'Hoodies',
    gender: 'Unisex',
    visualKind: 'hoodie',
    names: [
      'Shuffle Heavyweight Street Hoodie',
      'Zip-Up Brushed Fleece Lounge Hoodie',
      'Acid-Dyed Relaxed Studio Hoodie',
      'Minimalist Tonal Embroidered Hoodie',
      'Cropped Pastel Terry Athletic Hoodie',
    ],
    descBase: 'Thick 400+ GSM combed cotton fleece featuring double-lined hood and structured cuffs built to last seasons.',
    fabric: '100% Organic Cotton Fleece',
    basePrice: 2699,
    discountRange: [22, 36],
    sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
    tags: ['trending', 'bestseller'],
    flagshipPhoto: PHOTO.purpleHoodie,
    flagshipPosition: 'center 35%',
  },
  {
    cat: 'western-fashion',
    sub: 'Jackets',
    gender: 'Unisex',
    visualKind: 'jacket',
    names: [
      'Structured Tailored Studio Blazer',
      'Cropped Faux-Suede Moto Jacket',
      'Quilted Lightweight Bomber Jacket',
      'Classic Washed Denim Trucker Jacket',
      'Water-Resistant Trench Overcoat',
    ],
    descBase: 'Clean outerwear silhouettes designed for sharp layering across chilly commutes and airport travel.',
    fabric: 'Twill Wool Blend / Suede / Denim',
    basePrice: 4499,
    discountRange: [18, 32],
    sizes: ['S', 'M', 'L', 'XL'],
    tags: ['premium', 'new'],
    flagshipPhoto: PHOTO.lavenderBlazer,
    flagshipPosition: '68% 18%',
  },
  {
    cat: 'western-fashion',
    sub: 'Co-Ord Sets',
    gender: 'Women',
    visualKind: 'coord_western',
    names: [
      'Relaxed Linen Resort Two-Piece',
      'Tailored Vest & Wide Trouser Set',
      'Plush Knit Lounge Co-Ord Duo',
      'Belted Safari Shirt & Short Set',
      'Structured Crepe Evening Co-Ord',
    ],
    descBase: 'Effortless monochrome matching sets crafted to style together or mix separately across your closet.',
    fabric: 'Linen Blend & Soft Ponte Knit',
    basePrice: 3299,
    discountRange: [22, 36],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    tags: ['trending', 'new'],
  },
  {
    cat: 'western-fashion',
    sub: 'Handbags',
    gender: 'Women',
    visualKind: 'handbag',
    names: [
      'Structured Pebbled Top-Handle Tote',
      'Quilted Chain Crossbody Saddle Bag',
      'Minimalist Crescent Shoulder Bag',
      'Evening Satin Pearl Clutch Purse',
    ],
    descBase: 'Refined everyday carry crafted in supple vegan leather with brushed metallic clasps and lined zip pockets.',
    fabric: 'Full-Grain Vegan Leather',
    basePrice: 3999,
    discountRange: [20, 35],
    sizes: ['Standard'],
    tags: ['premium', 'bestseller'],
    flagshipPhoto: PHOTO.roseHandbag,
    flagshipPosition: '72% 52%',
  },
  {
    cat: 'western-fashion',
    sub: 'Fashion Accessories',
    gender: 'Unisex',
    visualKind: 'accessory',
    names: [
      'Polarized Acetate Cat-Eye Sunglasses',
      'Gold-Plated Sculpted Hoop Earrings',
      'Reversible Pebble Leather Belt',
      'Silk Twill Printed Neck Scarf',
    ],
    descBase: 'Finishing touches engineered with tarnish-resistant plating, crisp hardware, and gift-ready packaging.',
    fabric: 'Acetate / Brass / Pure Silk',
    basePrice: 1299,
    discountRange: [24, 42],
    sizes: ['One Size'],
    tags: ['new', 'bestseller'],
  },
  {
    cat: 'western-fashion',
    sub: 'Sneakers',
    gender: 'Unisex',
    visualKind: 'sneakers',
    names: [
      'CloudStride Retro Runner Sneakers',
      'Minimalist Chalk Leather Court Shoe',
      'High-Top Canvas Streetwear Sneaker',
      'Chunky Knit Breathable Trainer',
      'Suede Panel Heritage Low-Top',
    ],
    descBase: 'Responsive cushioned midsoles paired with clean panelling and breathable mesh or supple leather uppers.',
    fabric: 'Micro-Leather & High-Grip Rubber',
    basePrice: 3899,
    discountRange: [22, 40],
    sizes: ['UK 6', 'UK 7', 'UK 8', 'UK 9', 'UK 10'],
    tags: ['trending', 'bestseller', 'new'],
    flagshipPhoto: PHOTO.whiteSneakers,
    flagshipPosition: '72% 52%',
  },
];

function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function seedExtendedFashionCatalog() {
  // 1. Ensure the 3 major fashion categories exist
  const insertCat = db.prepare(
    `INSERT OR IGNORE INTO categories (slug, name, icon, description, sort_order) VALUES (?, ?, ?, ?, ?)`
  );
  for (const c of FASHION_CATEGORIES) {
    insertCat.run(c.slug, c.name, c.icon, c.description, c.sort_order);
  }

  // Reorder existing categories nicely so Pakistani, Indian & Western lead the sidebar
  const reorder = db.prepare(`UPDATE categories SET sort_order = ? WHERE slug = ?`);
  reorder.run(1, 'pakistani-fashion');
  reorder.run(2, 'indian-fashion');
  reorder.run(3, 'western-fashion');
  reorder.run(4, 'fashion');
  reorder.run(5, 'electronics');
  reorder.run(6, 'mobile-accessories');
  reorder.run(7, 'home-kitchen');
  reorder.run(8, 'beauty-personal-care');
  reorder.run(9, 'grocery');
  reorder.run(10, 'books-stationery');
  reorder.run(11, 'sports-fitness');

  const catMap = new Map<string, number>();
  const cats = db.prepare(`SELECT id, slug FROM categories`).all() as { id: number; slug: string }[];
  for (const c of cats) catMap.set(c.slug, c.id);

  // Check if extended catalog already seeded
  const existing = (
    db.prepare(`SELECT COUNT(*) as count FROM products WHERE sku LIKE 'LUX-EXT-%'`).get() as {
      count: number;
    }
  ).count;
  if (existing >= 180) return;

  const insertProd = db.prepare(`
    INSERT OR IGNORE INTO products (
      sku, slug, name, category_id, sub_category, gender, short_description, description,
      original_price, price, discount_percent, rating, review_count, stock,
      colors_json, sizes_json, specs_json, image_url, image_position,
      visual_kind, visual_accent, visual_bg, badge,
      is_featured, is_bestseller, is_new_arrival, collection_tags_json
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  let seq = 1;
  const tx = db.transaction(() => {
    for (const group of GROUPS) {
      const catId = catMap.get(group.cat);
      if (!catId) continue;

      group.names.forEach((name, idx) => {
        const sku = `LUX-EXT-${String(seq).padStart(3, '0')}`;
        const slug = `${slugify(name)}-${seq}`;
        const p1 = PALETTES[(seq * 3 + idx) % PALETTES.length];
        const p2 = PALETTES[(seq * 5 + idx + 2) % PALETTES.length];
        const p3 = PALETTES[(seq * 7 + idx + 4) % PALETTES.length];

        const [dMin, dMax] = group.discountRange;
        const discountPct = dMin + ((seq * 7 + idx * 3) % (dMax - dMin + 1));
        const priceBump = ((seq % 5) - 2) * 200;
        const originalPrice = Math.max(999, Math.round((group.basePrice + priceBump) / 50) * 50 - 1);
        const price = Math.max(499, Math.round((originalPrice * (100 - discountPct)) / 100 / 50) * 50 - 1);
        const computedDiscount = Math.max(5, Math.round(((originalPrice - price) / originalPrice) * 100));

        const rating = Number((4.4 + ((seq * 3) % 6) * 0.1).toFixed(1));
        const reviewCount = 24 + ((seq * 17) % 210);
        const stock = 8 + ((seq * 11) % 44);

        const tags = [...group.tags];
        if (idx === 0 && !tags.includes('trending')) tags.push('trending');
        if (idx === 1 && !tags.includes('new')) tags.push('new');
        if (computedDiscount >= 32 && !tags.includes('bestseller')) tags.push('bestseller');

        const badge =
          idx === 0 && group.flagshipPhoto
            ? 'TRENDING'
            : computedDiscount >= 35
            ? `${computedDiscount}% OFF`
            : tags.includes('premium')
            ? 'PREMIUM'
            : tags.includes('new')
            ? 'NEW'
            : tags.includes('festive')
            ? 'FESTIVE'
            : null;

        const shortDesc = `${group.sub} · ${group.descBase.slice(0, 74)}...`;
        const specs = {
          Collection: group.sub,
          Category: group.cat.replace('-', ' ').replace(/\b\w/g, (m) => m.toUpperCase()),
          Fabric: group.fabric,
          Gender: group.gender,
          Care: group.cat === 'western-fashion' ? 'Gentle Machine Wash' : 'Dry Clean Recommended',
          Dispatch: 'Ships worldwide in 24–48 hrs',
        };

        // Use real generated studio photo on the flagship item of matching groups
        const usePhoto = idx === 0 && group.flagshipPhoto ? group.flagshipPhoto : null;

        insertProd.run(
          sku,
          slug,
          name,
          catId,
          group.sub,
          group.gender,
          shortDesc,
          group.descBase,
          originalPrice,
          price,
          computedDiscount,
          rating,
          reviewCount,
          stock,
          JSON.stringify([
            { name: p1.name, hex: p1.hex },
            { name: p2.name, hex: p2.hex },
            { name: p3.name, hex: p3.hex },
          ]),
          JSON.stringify(group.sizes),
          JSON.stringify(specs),
          usePhoto,
          group.flagshipPosition ?? 'center 15%',
          group.visualKind,
          p1.hex,
          p1.bg,
          badge,
          idx === 0 ? 1 : 0,
          tags.includes('bestseller') ? 1 : 0,
          tags.includes('new') ? 1 : 0,
          JSON.stringify(tags)
        );
        seq += 1;
      });
    }
  });
  tx();

  // Backfill collection_tags_json for the original 32 products if empty
  db.prepare(`
    UPDATE products
    SET collection_tags_json = '["trending","bestseller"]'
    WHERE sku NOT LIKE 'LUX-EXT-%' AND (collection_tags_json IS NULL OR collection_tags_json = '[]') AND is_bestseller = 1
  `).run();
  db.prepare(`
    UPDATE products
    SET collection_tags_json = '["new"]'
    WHERE sku NOT LIKE 'LUX-EXT-%' AND (collection_tags_json IS NULL OR collection_tags_json = '[]') AND is_new_arrival = 1
  `).run();
}
