const fs = require("fs").promises;
const sharp = require("sharp");
const path = require("path");

async function procesarImagenBuffer(file, carpetaDestino, prefijo) {
  if (!file) return null;

  // Nombre del archivo
  const fileName = `${prefijo}-${Date.now()}.webp`;

  // Ruta absoluta donde se guarda
  const outputPath = path.join(carpetaDestino, fileName);

  // Crear carpeta si no existe
  await fs.mkdir(carpetaDestino, { recursive: true });

  // Procesar y guardar
  await sharp(file.buffer).resize(300).webp({ quality: 70 }).toFile(outputPath);

  // Retornar la ruta relativa con "uploads/"
  return path
    .join("uploads", path.basename(carpetaDestino), fileName)
    .replace(/\\/g, "/");
}

async function procesarPDFBuffer(file, carpeta, prefijo) {
  const nombre = `${prefijo}-${Date.now()}.pdf`;
  const ruta = path.join(carpeta, nombre);

  await fs.mkdir(carpeta, { recursive: true });
  await fs.writeFile(ruta, file.buffer);

  return path
    .join("uploads", path.basename(carpeta), nombre)
    .replace(/\\/g, "/");
}

async function eliminarArchivo(ruta) {
  if (!ruta) return;
  await fs.unlink(ruta).catch(() => {});
}

module.exports = {
  procesarImagenBuffer,
  procesarPDFBuffer,
  eliminarArchivo,
};
