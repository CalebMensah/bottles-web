import { supabase, supabaseAdmin } from '../db/supabaseClient.js';
import { uploadProductImages, deleteProductImages } from '../services/storage.service.js';
import { logger } from '../utils/logger.js';

const PRODUCT_SELECT = `
  id, name, description, is_active, created_at,
  product_variants (id, size_label, sku, price, stock_quantity, low_stock_threshold, is_active),
  product_images (id, image_url, sort_order, is_primary)
`;

// Public: list active products with their variants and images
export const getProducts = async (req, res) => {
  const { data, error } = await supabase
    .from('products')
    .select(PRODUCT_SELECT)
    .eq('is_active', true)
    .order('created_at', { ascending: false });

  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
};

// Staff: list ALL products (including inactive) with variants and images
export const getAllProductsAdmin = async (req, res) => {
  console.log("begining to ferch admin products")
  const { data, error } = await supabaseAdmin
    .from('products')
    .select(PRODUCT_SELECT)
    .order('created_at', { ascending: false });

  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
};

// Get a single product by id, with variants and images
export const getProductById = async (req, res) => {
  const { id } = req.params;

  const { data, error } = await supabase
    .from('products')
    .select(PRODUCT_SELECT)
    .eq('id', id)
    .single();

  if (error) return res.status(404).json({ error: 'Product not found' });
  res.json(data);
};

// Staff: create a product with its variants and images in one atomic transaction
export const createProduct = async (req, res) => {
  const { name, description, variants } = req.body;

  // Create product + variants + initial stock atomically via Postgres function
  const { data: productId, error } = await supabaseAdmin.rpc('create_product_with_variants', {
    p_name: name.trim(),
    p_description: description || null,
    p_variants: variants,
    p_created_by: req.staffProfile.id,
  });

  if (error) return res.status(400).json({ error: error.message });

  // Images handled as a separate step - image upload failure shouldn't undo the product
  if (req.files && req.files.length > 0) {
    try {
      const uploadedImages = await uploadProductImages(req.files);

      const imageRows = uploadedImages.map((img, index) => ({
        product_id: productId,
        image_url: img.imageUrl,
        storage_path: img.storagePath,
        sort_order: index,
        is_primary: index === 0,
      }));

      const { error: imageError } = await supabaseAdmin.from('product_images').insert(imageRows);

      if (imageError) {
        return res.status(500).json({
          error: `Product created, but saving image records failed: ${imageError.message}`,
          product_id: productId,
        });
      }
    } catch (uploadError) {
      logger.error({ err: uploadError, productId }, 'Image upload failed during product creation');
      return res.status(500).json({
        error: `Product created, but image upload failed: ${uploadError.message}`,
        product_id: productId,
      });
    }
  }

  const { data: product, error: fetchError } = await supabaseAdmin
    .from('products')
    .select(PRODUCT_SELECT)
    .eq('id', productId)
    .single();

  if (fetchError) return res.status(500).json({ error: fetchError.message });

  logger.info({ productId, createdBy: req.staffProfile.id }, 'Product created');
  res.status(201).json(product);
};

// Staff: update product details, optionally add new images and/or remove existing ones
export const updateProduct = async (req, res) => {
  const { id } = req.params;
  const { name, description, is_active, remove_image_ids } = req.body || {};

  const { data: existingProduct, error: findError } = await supabaseAdmin
    .from('products')
    .select('id')
    .eq('id', id)
    .single();

  if (findError || !existingProduct) {
    return res.status(404).json({ error: 'Product not found' });
  }

  const updates = {};
  if (name !== undefined) updates.name = name.trim();
  if (description !== undefined) updates.description = description;
  if (is_active !== undefined) updates.is_active = is_active;

  if (Object.keys(updates).length > 0) {
    const { error: updateError } = await supabaseAdmin
      .from('products')
      .update(updates)
      .eq('id', id);

    if (updateError) return res.status(500).json({ error: updateError.message });
  }

  // Remove specified images, if any
  if (remove_image_ids && Array.isArray(remove_image_ids) && remove_image_ids.length > 0) {
    const { data: imagesToDelete, error: fetchImagesError } = await supabaseAdmin
      .from('product_images')
      .select('id, storage_path')
      .in('id', remove_image_ids)
      .eq('product_id', id); // safety: only delete images that actually belong to this product

    if (fetchImagesError) return res.status(500).json({ error: fetchImagesError.message });

    if (imagesToDelete.length > 0) {
      try {
        await deleteProductImages(imagesToDelete.map((img) => img.storage_path));
      } catch (storageError) {
        return res.status(500).json({ error: storageError.message });
      }

      const { error: deleteRowsError } = await supabaseAdmin
        .from('product_images')
        .delete()
        .in('id', imagesToDelete.map((img) => img.id));

      if (deleteRowsError) return res.status(500).json({ error: deleteRowsError.message });
    }
  }

  // Add new images, if any were uploaded
  if (req.files && req.files.length > 0) {
    try {
      const uploadedImages = await uploadProductImages(req.files);

      const { data: existingImages } = await supabaseAdmin
        .from('product_images')
        .select('sort_order')
        .eq('product_id', id)
        .order('sort_order', { ascending: false })
        .limit(1);

      const startingOrder = existingImages?.length ? existingImages[0].sort_order + 1 : 0;

      const { data: primaryCheck } = await supabaseAdmin
        .from('product_images')
        .select('id')
        .eq('product_id', id)
        .eq('is_primary', true)
        .limit(1);

      const hasPrimary = primaryCheck && primaryCheck.length > 0;

      const imageRows = uploadedImages.map((img, index) => ({
        product_id: id,
        image_url: img.imageUrl,
        storage_path: img.storagePath,
        sort_order: startingOrder + index,
        is_primary: !hasPrimary && index === 0,
      }));

      const { error: insertImagesError } = await supabaseAdmin
        .from('product_images')
        .insert(imageRows);

      if (insertImagesError) return res.status(500).json({ error: insertImagesError.message });
    } catch (uploadError) {
      return res.status(500).json({ error: uploadError.message });
    }
  }

  const { data: product, error: fetchError } = await supabaseAdmin
    .from('products')
    .select(PRODUCT_SELECT)
    .eq('id', id)
    .single();

  if (fetchError) return res.status(500).json({ error: fetchError.message });

  logger.info({ productId: id, updatedBy: req.staffProfile.id }, 'Product updated');
  res.json(product);
};

// Staff: delete a product (cascades to variants and image rows; also cleans up storage files)
export const deleteProduct = async (req, res) => {
  const { id } = req.params;

  const { data: images } = await supabaseAdmin
    .from('product_images')
    .select('storage_path')
    .eq('product_id', id);

  const { error } = await supabaseAdmin.from('products').delete().eq('id', id);

  if (error) return res.status(500).json({ error: error.message });

  if (images && images.length > 0) {
    try {
      await deleteProductImages(images.map((img) => img.storage_path));
    } catch (storageError) {
      // Product is already deleted at this point - log, don't fail the request
      logger.error({ err: storageError, productId: id }, 'Orphaned storage files after product delete');
    }
  }

  logger.info({ productId: id, deletedBy: req.staffProfile.id }, 'Product deleted');
  res.json({ message: 'Product deleted' });
};

export const searchProducts = async (req, res) => {
  const { q } = req.query;

  const escaped = q.replace(/[%_]/g, '\\$&'); // escape LIKE wildcards

  const { data, error } = await supabaseAdmin
    .from('products')
    .select(`
      id, name,
      product_variants (id, size_label, sku, price, stock_quantity, is_active)
    `)
    .ilike('name', `%${escaped}%`)
    .eq('is_active', true)
    .limit(10);

  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
};

// Public: products with the most units sold in the last 14 days.
// Falls back to most recently added products if there's no sales data yet.
export const getTrendingProducts = async (req, res) => {
  const { data: topSellers, error } = await supabaseAdmin.rpc('get_top_selling_products', {
    p_days: 14,
    p_limit: 8,
  });

  if (error) return res.status(500).json({ error: error.message });

  if (!topSellers || topSellers.length === 0) {
    const { data: fallback, error: fallbackError } = await supabase
      .from('products')
      .select(PRODUCT_SELECT)
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .limit(8);

    if (fallbackError) return res.status(500).json({ error: fallbackError.message });
    return res.json(fallback);
  }

  const ids = topSellers.map((row) => row.product_id);
  const { data: products, error: productsError } = await supabase
    .from('products')
    .select(PRODUCT_SELECT)
    .in('id', ids)
    .eq('is_active', true);

  if (productsError) return res.status(500).json({ error: productsError.message });

  // Preserve the sales-ranked order — .in() does not guarantee it.
  const ordered = ids.map((id) => products.find((p) => p.id === id)).filter(Boolean);
  res.json(ordered);
};

// Public: all-time best-selling products.
// Same fallback behavior as trending for a shop with no sales yet.
export const getPopularProducts = async (req, res) => {
  const { data: topSellers, error } = await supabaseAdmin.rpc('get_top_selling_products', {
    p_days: null,
    p_limit: 8,
  });

  if (error) return res.status(500).json({ error: error.message });

  if (!topSellers || topSellers.length === 0) {
    const { data: fallback, error: fallbackError } = await supabase
      .from('products')
      .select(PRODUCT_SELECT)
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .limit(8);

    if (fallbackError) return res.status(500).json({ error: fallbackError.message });
    return res.json(fallback);
  }

  const ids = topSellers.map((row) => row.product_id);
  const { data: products, error: productsError } = await supabase
    .from('products')
    .select(PRODUCT_SELECT)
    .in('id', ids)
    .eq('is_active', true);

  if (productsError) return res.status(500).json({ error: productsError.message });

  const ordered = ids.map((id) => products.find((p) => p.id === id)).filter(Boolean);
  res.json(ordered);
};