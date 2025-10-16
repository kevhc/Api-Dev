// ✅ Configuración centralizada de JWT
module.exports = {
  jwtSecret: process.env.JWT_SECRET || "tu_secreto_seguro",
  jwtExpiresIn: "2h", // ⏱️ ajusta según lo que necesites
};
