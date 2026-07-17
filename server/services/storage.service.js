import { supabaseAdmin } from '../db/supabaseClient.js';
import crypto from 'crypto';

export const uploadProductImage = async (file) => {
  const fileExt = file.originalname.split('.').pop();
  const fileName = `${crypto.randomUUID()}.${fileExt}`;
  const filePath = `products/${fileName}`;

  const { error } = await supabaseAdmin.storage
    .from('product-images')
    .upload(filePath, file.buffer, {
      contentType: file.mimetype,
      upsert: false,
    });

  if (error) throw new Error(`Image upload failed: ${error.message}`);

  const { data } = supabaseAdmin.storage
    .from('product-images')
    .getPublicUrl(filePath);

  return { imageUrl: data.publicUrl, storagePath: filePath };
};

// Upload multiple files in parallel, return array of {imageUrl, storagePath}
export const uploadProductImages = async (files) => {
  return Promise.all(files.map(file => uploadProductImage(file)));
};

export const deleteProductImages = async (storagePaths) => {
  if (!storagePaths || storagePaths.length === 0) return;

  const { error } = await supabaseAdmin.storage
    .from('product-images')
    .remove(storagePaths);

  if (error) throw new Error(`Failed to delete images from storage: ${error.message}`);
};