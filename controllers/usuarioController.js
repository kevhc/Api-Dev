const { isValidObjectId } = require("mongoose");
const Usuario = require("../models/Usuario");
const argon2 = require("argon2");
const { v4: uuidv4 } = require("uuid");
const {
  procesarImagenBuffer,
  eliminarArchivo,
} = require("../utils/manejoArchivos");
const { ok, error } = require("../utils/respuesta");
const { isSuperAdmin, isAdmin, isUser } = require("../utils/roles");
const { sanitize } = require("../utils/sanitize");

/* ============================================================
   🔒 Sanitiza usuario (ya global pero se mantiene por compatibilidad)
============================================================ */
const sanitizeUser = (u) => sanitize(u, ["clave", "__v"]);

/* ============================================================
   🚀 CREAR USUARIO (SuperAdmin / Admin)
============================================================ */
exports.crearUsuario = async (req, res) => {
  try {
    if (!isAdmin(req.usuarioRol) && !isSuperAdmin(req.usuarioRol))
      return error(res, "⛔ No autorizado para crear usuarios", 403);

    const {
      uuid,
      nombre,
      apellido,
      email,
      telefono,
      usuario,
      clave,
      rol,
      estado = 1,
      sincronizado = true,
      id_empresa: idEmpresaBody,
    } = req.body;

    // 📦 Determinar empresa
    let id_empresa = req.id_empresa;
    if (
      isSuperAdmin(req.usuarioRol) &&
      idEmpresaBody &&
      idEmpresaBody !== "null" &&
      idEmpresaBody !== ""
    )
      id_empresa = idEmpresaBody;
    if (!id_empresa || id_empresa === "null") id_empresa = req.id_empresa;

    // ⚠️ Validaciones base
    if (!uuid || !usuario || !clave || !nombre || !id_empresa)
      return error(
        res,
        "Campos obligatorios incompletos o empresa inválida",
        400
      );

    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      return error(res, "Formato de correo inválido", 400);

    // 🔍 Duplicados
    const duplicado = await Usuario.findOne({
      $or: [{ uuid }, { usuario }, { email }],
    }).lean();
    if (duplicado) return error(res, "⚠️ Usuario duplicado", 409);

    // 🔒 Hashear clave
    const hashedClave = await argon2.hash(clave);

    // 🖼️ Procesar imágenes
    let rutaFoto = null,
      rutaFirma = null;
    if (req.files?.foto)
      rutaFoto = await procesarImagenBuffer(
        req.files.foto[0],
        "uploads/usuarios/",
        "foto"
      );
    if (req.files?.foto_firma)
      rutaFirma = await procesarImagenBuffer(
        req.files.foto_firma[0],
        "uploads/firma_usuario/",
        "firma"
      );

    // 🧩 Crear usuario
    const nuevo = await Usuario.create({
      uuid,
      nombre,
      apellido,
      email,
      telefono,
      usuario,
      clave: hashedClave,
      rol,
      estado,
      id_empresa,
      foto: rutaFoto,
      foto_firma: rutaFirma,
      sincronizado,
      syncStatus: sincronizado ? 1 : 0,
      fecha_sync: sincronizado ? new Date() : null,
    });

    return ok(res, "✅ Usuario creado correctamente", sanitizeUser(nuevo), 201);
  } catch (err) {
    console.error("❌ [UsuarioController] Error en crearUsuario:", err);
    if (req.files?.foto)
      await eliminarArchivo(req.files.foto[0].path).catch(() => {});
    if (req.files?.foto_firma)
      await eliminarArchivo(req.files.foto_firma[0].path).catch(() => {});
    return error(res, "Error interno del servidor", 500);
  }
};

/* ============================================================
   ✏️ ACTUALIZAR USUARIO
============================================================ */
exports.actualizarUsuario = async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) return error(res, "⚠️ ID inválido", 400);

  try {
    const filtro = isSuperAdmin(req.usuarioRol)
      ? { _id: id }
      : { _id: id, id_empresa: req.id_empresa };

    const usuario = await Usuario.findOne(filtro);
    if (!usuario) return error(res, "⚠️ Usuario no encontrado", 404);

    // 👤 Un usuario común solo puede editar su propio perfil
    if (isUser(req.usuarioRol) && String(req.usuarioId) !== String(id))
      return error(res, "⛔ No puedes editar otros usuarios", 403);

    const {
      nombre,
      apellido,
      email,
      telefono,
      rol,
      estado,
      usuario: usuarioLogin,
      clave,
      id_empresa: idEmpresaBody,
    } = req.body;

    // 📦 Empresa
    let id_empresa = usuario.id_empresa;
    if (
      isSuperAdmin(req.usuarioRol) &&
      idEmpresaBody &&
      idEmpresaBody !== "null" &&
      idEmpresaBody !== ""
    )
      id_empresa = idEmpresaBody;
    else id_empresa = req.id_empresa;

    // 🔍 Validaciones duplicadas
    if (email && email !== usuario.email) {
      const dupEmail = await Usuario.findOne({ email }).lean();
      if (dupEmail) return error(res, "⚠️ Email ya registrado", 409);
      usuario.email = email;
    }

    if (usuarioLogin && usuarioLogin !== usuario.usuario) {
      const dupUser = await Usuario.findOne({ usuario: usuarioLogin }).lean();
      if (dupUser) return error(res, "⚠️ Usuario ya existente", 409);
      usuario.usuario = usuarioLogin;
    }

    // 🔒 Clave nueva
    if (clave && clave.trim() !== "") usuario.clave = await argon2.hash(clave);

    // 📸 Fotos
    if (req.files?.foto) {
      if (usuario.foto) await eliminarArchivo(usuario.foto).catch(() => {});
      usuario.foto = await procesarImagenBuffer(
        req.files.foto[0],
        "uploads/usuarios/",
        "foto"
      );
    }
    if (req.files?.foto_firma) {
      if (usuario.foto_firma)
        await eliminarArchivo(usuario.foto_firma).catch(() => {});
      usuario.foto_firma = await procesarImagenBuffer(
        req.files.foto_firma[0],
        "uploads/firma_usuario/",
        "firma"
      );
    }

    // 🧩 Campos simples
    if (nombre) usuario.nombre = nombre;
    if (apellido) usuario.apellido = apellido;
    if (telefono) usuario.telefono = telefono;

    // 🎯 Rol y estado
    if (isAdmin(req.usuarioRol) || isSuperAdmin(req.usuarioRol)) {
      if (rol !== undefined) {
        if (isAdmin(req.usuarioRol) && rol === 2)
          return error(res, "Un Admin no puede asignar SuperAdmin", 403);
        usuario.rol = rol;
      }
      if (estado !== undefined) usuario.estado = estado;
    }

    // 🔁 Sincronización
    usuario.id_empresa = id_empresa;
    usuario.sincronizado = false;
    usuario.syncStatus = 0;
    usuario.fecha_sync = null;

    const actualizado = await usuario.save();
    return ok(
      res,
      "✏️ Usuario actualizado correctamente",
      sanitizeUser(actualizado)
    );
  } catch (err) {
    console.error("❌ [UsuarioController] Error en actualizarUsuario:", err);
    return error(res, "Error interno del servidor");
  }
};

/* ============================================================
   🗑️ ELIMINAR USUARIO (Hard / Soft)
============================================================ */
exports.eliminarUsuario = async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) return error(res, "⚠️ ID inválido", 400);

  try {
    const filtro = isSuperAdmin(req.usuarioRol)
      ? { _id: id }
      : { _id: id, id_empresa: req.id_empresa };

    const usuario = await Usuario.findOne(filtro);
    if (!usuario) return error(res, "⚠️ Usuario no encontrado", 404);

    if (isSuperAdmin(req.usuarioRol)) {
      if (usuario.foto) await eliminarArchivo(usuario.foto).catch(() => {});
      if (usuario.foto_firma)
        await eliminarArchivo(usuario.foto_firma).catch(() => {});
      await Usuario.deleteOne({ _id: id });
      return ok(res, "✅ Usuario eliminado permanentemente");
    }

    usuario.estado = 0;
    usuario.sincronizado = false;
    usuario.syncStatus = 0;
    usuario.fecha_sync = null;
    usuario.deletedAt = new Date();
    usuario.deletedBy = req.usuarioId || null;

    await usuario.save();
    return ok(res, "📌 Usuario desactivado correctamente");
  } catch (err) {
    console.error("❌ [UsuarioController] Error en eliminarUsuario:", err);
    return error(res, "Error interno del servidor");
  }
};

/* ============================================================
   📋 LISTAR USUARIOS
============================================================ */
exports.obtenerUsuarios = async (req, res) => {
  try {
    const filtro = {};
    if (isSuperAdmin(req.usuarioRol)) {
      // puede ver todos
    } else if (isAdmin(req.usuarioRol)) {
      filtro.id_empresa = req.id_empresa;
    } else {
      filtro._id = req.usuarioId;
    }

    const usuarios = await Usuario.find(filtro).sort({ createdAt: -1 }).lean();
    return ok(res, "📋 Lista de usuarios", usuarios.map(sanitizeUser));
  } catch (err) {
    console.error("❌ [UsuarioController] Error en obtenerUsuarios:", err);
    return error(res, "Error interno del servidor");
  }
};

/* ============================================================
   🔍 OBTENER POR ID
============================================================ */
exports.obtenerUsuarioPorId = async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) return error(res, "⚠️ ID inválido", 400);

  try {
    const filtro = isSuperAdmin(req.usuarioRol)
      ? { _id: id }
      : { _id: id, id_empresa: req.id_empresa };

    const usuario = await Usuario.findOne(filtro).lean();
    if (!usuario) return error(res, "⚠️ Usuario no encontrado", 404);

    return ok(res, "👤 Usuario encontrado", sanitizeUser(usuario));
  } catch (err) {
    console.error("❌ [UsuarioController] Error en obtenerUsuarioPorId:", err);
    return error(res, "Error interno del servidor");
  }
};

/* ============================================================
   👤 PERFIL (GET ME)
============================================================ */
exports.obtenerMiPerfil = async (req, res) => {
  try {
    const me = await Usuario.findById(req.usuarioId).lean();
    if (!me) return error(res, "No encontrado", 404);
    return ok(res, "Perfil obtenido correctamente", sanitizeUser(me));
  } catch (err) {
    console.error("❌ [UsuarioController] Error en obtenerMiPerfil:", err);
    return error(res, "Error interno del servidor");
  }
};

/* ============================================================
   📊 TOTAL / RESUMEN
============================================================ */
exports.obtenerTotalUsuarios = async (req, res) => {
  if (isUser(req.usuarioRol)) return error(res, "No autorizado", 403);
  try {
    const filtro = isSuperAdmin(req.usuarioRol)
      ? {}
      : { id_empresa: req.id_empresa };
    const total = await Usuario.countDocuments(filtro);
    return ok(res, "Total de usuarios", { total });
  } catch (err) {
    console.error("❌ [UsuarioController] Error en obtenerTotalUsuarios:", err);
    return error(res, "Error interno del servidor");
  }
};

exports.obtenerResumenRoles = async (req, res) => {
  if (isUser(req.usuarioRol)) return error(res, "No autorizado", 403);
  try {
    const base = isSuperAdmin(req.usuarioRol)
      ? {}
      : { id_empresa: req.id_empresa };
    const admins = await Usuario.countDocuments({ rol: 1, ...base });
    const usuarios = await Usuario.countDocuments({ rol: 0, ...base });
    return ok(res, "Resumen por roles", { admins, usuarios });
  } catch (err) {
    console.error("❌ [UsuarioController] Error en obtenerResumenRoles:", err);
    return error(res, "Error interno del servidor");
  }
};

exports.obtenerUltimosUsuarios = async (req, res) => {
  if (isUser(req.usuarioRol)) return error(res, "No autorizado", 403);
  try {
    const filtro = isSuperAdmin(req.usuarioRol)
      ? {}
      : { id_empresa: req.id_empresa };
    const ultimos = await Usuario.find(filtro)
      .sort({ createdAt: -1 })
      .limit(5)
      .lean();
    return ok(res, "Últimos usuarios", ultimos.map(sanitizeUser));
  } catch (err) {
    console.error(
      "❌ [UsuarioController] Error en obtenerUltimosUsuarios:",
      err
    );
    return error(res, "Error interno del servidor");
  }
};

/* ============================================================
   ⚙️ CREAR SUPERADMIN INICIAL
============================================================ */
exports.crearSuperAdminInicial = async (req, res) => {
  try {
    const existe = await Usuario.findOne({ rol: 2 });
    if (existe) return error(res, "Ya existe un SuperAdmin", 400);

    const hashedClave = await argon2.hash("123456");
    const superAdmin = await Usuario.create({
      uuid: uuidv4(),
      nombre: "Super",
      apellido: "Admin",
      usuario: "superadmin",
      email: "superadmin@tuapp.com",
      clave: hashedClave,
      rol: 2,
      estado: 1,
      sincronizado: true,
      fecha_sync: new Date(),
    });

    return ok(res, "SuperAdmin creado correctamente", sanitizeUser(superAdmin));
  } catch (err) {
    console.error(
      "❌ [UsuarioController] Error en crearSuperAdminInicial:",
      err
    );
    return error(res, "Error interno del servidor");
  }
};
