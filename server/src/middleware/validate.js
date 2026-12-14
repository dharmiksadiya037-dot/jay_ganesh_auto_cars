import { validationResult } from "express-validator";

/** Turn express-validator errors into a single readable 400 response. */
export const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (errors.isEmpty()) return next();
  res.status(400);
  next(new Error(errors.array().map((e) => e.msg).join(", ")));
};
