import jwt from "jsonwebtoken";

export const genToken = async (id, name, role) => {
  if (!process.env.JWT_SECRET) {
    throw new Error("Sign-in is not configured: JWT_SECRET is missing from backend/.env. Add it and restart the backend.");
  }
  return jwt.sign({ id, name, role }, process.env.JWT_SECRET, {
    expiresIn: "1d",
  });
};
