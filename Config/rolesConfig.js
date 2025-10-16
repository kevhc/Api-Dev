// rolesConfig.js
// Roles:
// 0 = Usuario
// 1 = Admin
// 2 = SuperAdmin

const permisos = {
  usuarios: {
    create: [1, 2],
    read: [1, 2],
    update: [1, 2],
    delete: [2], // solo superadmin elimina usuarios
  },
  empresas: {
    create: [2],
    read: [2],
    update: [2],
    delete: [2],
  },
  productores: {
    create: [0, 1, 2],
    read: [0, 1, 2],
    update: [0, 1, 2],
    delete: [0, 1, 2],
  },
  parcelas: {
    create: [0, 1, 2],
    read: [0, 1, 2],
    update: [0, 1, 2],
    delete: [0, 1, 2],
  },
  certificados: {
    create: [1, 2],
    read: [1, 2],
    update: [1, 2],
    delete: [1, 2],
  },
  preguntas: {
    create: [1, 2],
    read: [1, 2],
    update: [1, 2],
    delete: [1, 2],
  },
  formularios: {
    create: [0, 1, 2],
    read: [0, 1, 2],
    update: [0, 1, 2],
    delete: [0, 1, 2],
  },
  respuestas: {
    create: [0, 1, 2],
    read: [0, 1, 2],
    update: [0, 1, 2],
    delete: [0, 1, 2],
  },
};

module.exports = permisos;
