// utils/roles.js

/**
 * 🔐 Funciones simples de control de rol
 */
exports.isUser = (rol) => rol === 0; // Usuario común
exports.isAdmin = (rol) => rol === 1; // Admin
exports.isSuperAdmin = (rol) => rol === 2; // SuperAdmin
