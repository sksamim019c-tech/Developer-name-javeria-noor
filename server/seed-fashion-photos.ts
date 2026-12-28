import { db } from './db.ts';

const IMG = {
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
};

const CATEGORY_SORT_ORDER: Record<string, number> = {
  'pakistani-fashion': 1,
  'indian-fashion': 2,
  'western-fashion': 3,
  mobiles: 4,
  electronics: 5,
  fashion: 6,
  'mobile-accessories': 7,
  'home-kitchen': 8,
  'beauty-personal-care': 9,
  grocery: 10,
  'books-stationery': 11,
  'sports-fitness': 12,
};

// Exact product-name -> matching studio photo assignments.
// Never overwrites custom admin-uploaded (/uploads/...) images.
const EXACT_NAME_PHOTOS: Array<{ name: string; image: string; position?: string; gender?: string }> = [
  // Pakistani Lawn / Chiffon / Three-Piece / Women's Kurtas
  { name: 'Dewdrop Pastel Schiffli Lawn Suit', image: IMG.pkLawn, position: 'top' },
  { name: 'Breezy Meadow Printed Lawn Suit', image: IMG.pkLawn, position: 'top' },
  { name: 'Iris Garden Three-Piece Lawn', image: IMG.pkLawn, position: 'top' },
  { name: 'Mehreen Pintuck Long Kurta', image: IMG.pkLawn, position: 'top', gender: 'Women' },

  // Pakistani Farshi Salwar Suits
  { name: 'Gulbahar Pastel Farshi Salwar Set', image: IMG.pkFarshi, position: 'top' },
  { name: 'Nargis Gotta-Patti Farshi Suit', image: IMG.pkFarshi, position: 'top' },
  { name: 'Royal Lucknowi Farshi Salwar Suit', image: IMG.pkFarshi, position: 'top' },

  // Pakistani Embroidered / Festive / Velvet
  { name: 'Amina Zari Embroidered Designer Suit', image: IMG.pkFestive, position: 'top' },
  { name: 'Royal Plum Micro-Velvet Zardozi Suit', image: IMG.velvet, position: 'top' },

  // Indian Chikankari / Kurtis
  { name: 'Chandra Ivory Mirror Chikankari', image: IMG.inChikankari, position: 'top' },
  { name: 'Lucknowi Mulmul Shadow Chikankari', image: IMG.inChikankari, position: 'top' },
  { name: 'Vaani Pastel Lilac Chikankari', image: IMG.inChikankari, position: 'top' },

  // Indian Designer Sarees
  { name: 'Pastel Organza Floral Drape Saree', image: IMG.inSaree, position: 'top' },
  { name: 'Ready-Pleat Lavender Georgette Saree', image: IMG.inSaree, position: 'top' },

  // Indian Anarkali
  { name: 'Madhuri Silk Mirror Anarkali Suit', image: IMG.inAnarkali, position: 'top' },

  // Men's Ethnic Kurtas (actual men's products only!)
  { name: 'Tariq Ivory Embroidered Men Kurta', image: IMG.mensKurta, position: 'top', gender: 'Men' },
  { name: 'Aarav Pastel Threadwork Men Kurta', image: IMG.mensKurta, position: 'top', gender: 'Men' },
  { name: 'Vihaan Jacquard Nehru Kurta', image: IMG.mensKurta, position: 'top', gender: 'Men' },
  { name: 'Kabir Raw Silk Festive Men Kurta', image: IMG.mensKurta, position: 'top', gender: 'Men' },
  { name: 'Devansh Tussar Silk Nehru Kurta', image: IMG.mensKurta, position: 'top', gender: 'Men' },

  // Western Fashion (exact matches)
  { name: 'Lavender Wrap Midi Cocktail Dress', image: IMG.wDress, position: 'top' },
  { name: 'Washed Linen Boyfriend Shirt', image: IMG.wDenimCoord, position: 'top' },
  { name: 'High-Rise Straight Vintage Denim', image: IMG.wDenimCoord, position: 'top' },
  { name: 'Poplin Relaxed Oversized Shirt', image: IMG.wDenimCoord, position: 'top' },
  { name: 'Structured Tailored Studio Blazer', image: IMG.wBlazer, position: 'top' },
  { name: 'Shuffle Heavyweight Street Hoodie', image: IMG.wHoodie, position: 'top' },
  { name: 'Structured Pebbled Top-Handle Tote', image: IMG.wHandbag, position: 'center' },
  { name: 'CloudStride Retro Runner Sneakers', image: IMG.wSneakers, position: 'center' },
];

// Gentle sub-category fallback ONLY for empty image slots where the photo genuinely fits the garment silhouette
const SUBCAT_FALLBACK_PHOTOS: Array<{
  catSlug: string;
  subCategory: string;
  image: string;
  position: string;
  excludePattern?: string;
}> = [
  { catSlug: 'pakistani-fashion', subCategory: 'Pakistani Three-Piece Sets', image: IMG.pkLawn, position: 'top' },
  { catSlug: 'pakistani-fashion', subCategory: 'Chiffon Dupatta Sets', image: IMG.pkLawn, position: 'top' },
  { catSlug: 'pakistani-fashion', subCategory: 'Pakistani Embroidered Suits', image: IMG.pkFestive, position: 'top' },
  { catSlug: 'pakistani-fashion', subCategory: 'Luxury Festive Suits', image: IMG.pkFestive, position: 'top' },
  { catSlug: 'pakistani-fashion', subCategory: 'Pakistani Party Wear', image: IMG.pkFestive, position: 'top' },
  { catSlug: 'pakistani-fashion', subCategory: 'Velvet Embroidered Suits', image: IMG.velvet, position: 'top' },
  { catSlug: 'pakistani-fashion', subCategory: 'Pakistani Wedding Collection', image: IMG.velvet, position: 'top', excludePattern: 'sherwani' },
  { catSlug: 'indian-fashion', subCategory: 'Cotton Kurtis', image: IMG.inChikankari, position: 'top' },
  { catSlug: 'indian-fashion', subCategory: 'A-Line Kurtis', image: IMG.inChikankari, position: 'top' },
  { catSlug: 'indian-fashion', subCategory: 'Straight-Cut Kurta Sets', image: IMG.inChikankari, position: 'top' },
  { catSlug: 'indian-fashion', subCategory: 'Sharara Sets', image: IMG.inAnarkali, position: 'top' },
  { catSlug: 'indian-fashion', subCategory: 'Gharara Sets', image: IMG.inAnarkali, position: 'top' },
  { catSlug: 'indian-fashion', subCategory: 'Indian Festive Collection', image: IMG.inAnarkali, position: 'top' },
  { catSlug: 'indian-fashion', subCategory: 'Wedding Wear', image: IMG.inSaree, position: 'top', excludePattern: 'sherwani' },
  { catSlug: 'western-fashion', subCategory: 'Premium Dresses', image: IMG.wDress, position: 'top' },
  { catSlug: 'western-fashion', subCategory: 'Co-Ord Sets', image: IMG.wDenimCoord, position: 'top' },
];

export function applyFashionPhotosAndOrder() {
  const updateCatOrder = db.prepare(`UPDATE categories SET sort_order = ? WHERE slug = ?`);

  const findByName = db.prepare(`SELECT id, image_url FROM products WHERE name = ?`);
  const updateExact = db.prepare(
    `UPDATE products SET image_url = ?, image_position = ? WHERE id = ?`
  );
  const updateGender = db.prepare(`UPDATE products SET gender = ? WHERE id = ?`);

  const updateSubcatFirstTwo = db.prepare(
    `SELECT p.id, p.name, p.image_url
     FROM products p
     JOIN categories c ON c.id = p.category_id
     WHERE c.slug = ? AND p.sub_category = ? AND (p.image_url IS NULL OR p.image_url = '')
     ORDER BY p.is_featured DESC, p.review_count DESC
     LIMIT 2`
  );

  // Ensure the wrongly matched women's kurta gets fixed only if it still points at the bundled men's kurta image
  const fixMehreen = db.prepare(
    `UPDATE products
     SET image_url = ?, image_position = 'top'
     WHERE name = 'Mehreen Pintuck Long Kurta' AND image_url = ?`
  );

  const tx = db.transaction(() => {
    // 1. Put Mobiles right in the main category strip alongside Pakistani/Indian/Western Fashion & Electronics
    for (const [slug, order] of Object.entries(CATEGORY_SORT_ORDER)) {
      updateCatOrder.run(order, slug);
    }

    // 2. Fix wrong women's kurta photo assignment if still using bundled men's kurta photo
    fixMehreen.run(IMG.pkLawn, IMG.mensKurta);

    // 3. Apply exact name-matched studio photos (never overwrite custom admin /uploads/ images)
    for (const item of EXACT_NAME_PHOTOS) {
      const row = findByName.get(item.name) as { id: number; image_url: string | null } | undefined;
      if (!row) continue;
      if (row.image_url && row.image_url.startsWith('/uploads/')) continue;
      updateExact.run(item.image, item.position || 'top', row.id);
      if (item.gender) {
        updateGender.run(item.gender, row.id);
      }
    }

    // 4. Fill up to 2 blank-slot representative products in matching sub-categories (never overwrite existing photos)
    for (const rule of SUBCAT_FALLBACK_PHOTOS) {
      const candidates = updateSubcatFirstTwo.all(rule.catSlug, rule.subCategory) as Array<{
        id: number;
        name: string;
        image_url: string | null;
      }>;
      for (const c of candidates) {
        if (rule.excludePattern && c.name.toLowerCase().includes(rule.excludePattern)) continue;
        updateExact.run(rule.image, rule.position, c.id);
      }
    }
  });

  tx();
}
