// multer leaves non-file fields as plain strings, so JSON-shaped fields (like `variants`
// or `remove_image_ids` sent from form-data) need parsing before they hit zod/validate.
// Pass the field names that should be JSON-parsed.
export const parseMultipartJson = (fields) => (req, res, next) => {
  for (const field of fields) {
    if (req.body && typeof req.body[field] === 'string') {
      try {
        req.body[field] = JSON.parse(req.body[field]);
      } catch {
        return res.status(400).json({ error: `${field} must be valid JSON` });
      }
    }
  }
  next();
};
