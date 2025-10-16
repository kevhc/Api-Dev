const mongoose = require("mongoose");

const CertificadoSchema = new mongoose.Schema(
  {
    uuid: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true,
    },
    certificado: {
      type: String,
      required: true,
      trim: true,
    },
    estado: {
      type: Number,
      enum: [0, 1], // 0 = inactivo, 1 = activo
      default: 1,
      required: true,
    },
    pdfUrl: {
      type: String,
      default: null,
    },
    id_empresa: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Empresa",
      required: true,
      index: true,
    },
    // 📶 Offline
    sincronizado: { type: Boolean, default: true },
    fecha_sync: { type: Date, default: null },
  },
  { timestamps: true }
);

// Índices
CertificadoSchema.index({ id_empresa: 1, createdAt: -1 });
CertificadoSchema.index({ id_empresa: 1, certificado: 1 }, { unique: true });

module.exports = mongoose.model("Certificado", CertificadoSchema);
