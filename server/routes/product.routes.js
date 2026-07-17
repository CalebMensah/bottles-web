import express from 'express';
import {
  getProducts,
  getAllProductsAdmin,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  searchProducts,
  getTrendingProducts,
  getPopularProducts
} from '../controllers/product.controller.js';
import { verifyAuth, requireStaff } from '../middleware/auth.middleware.js';
import { upload } from '../middleware/upload.middleware.js';
import { validate, validateQuery} from '../middleware/validate.middleware.js';
import { parseMultipartJson } from '../middleware/parseMultipartJson.middleware.js';
import { createProductSchema, updateProductSchema, searchProductsSchema } from '../validators/product.validator.js';

const router = express.Router();

router.get('/', getProducts); // public storefront
router.get('/trending', getTrendingProducts);
router.get('/popular', getPopularProducts);
router.get('/admin', verifyAuth, requireStaff,getAllProductsAdmin);
router.get('/search', verifyAuth, requireStaff, validateQuery(searchProductsSchema), searchProducts);
router.get('/:id', getProductById); // public

router.post(
  '/',
  verifyAuth,
  requireStaff,
  upload.array('images', 6),
  parseMultipartJson(['variants']),
  validate(createProductSchema),
  createProduct
);

router.put(
  '/:id',
  verifyAuth,
  requireStaff,
  upload.array('images', 6),
  parseMultipartJson(['remove_image_ids']),
  updateProduct
);

router.delete('/:id', verifyAuth, requireStaff, deleteProduct);

export default router;
