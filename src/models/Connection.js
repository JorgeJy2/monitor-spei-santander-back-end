const mongoose = require('mongoose');

const connectionSchema = new mongoose.Schema(
  {
    bankKey: { type: String, required: true, unique: true, index: true },
    nombre: { type: String, required: true },
    flag_conexion: { type: String, required: true },
    periodo: { type: String },
    /** Última vez que se observó conexión al SPEI (actualiza en cada poll si está conectado). */
    lastConnectedAt: { type: Date, default: null },
    disconnectedAt: { type: Date, default: null },
    /** Dedup de avisos por umbral; se resetean al cambiar el episodio de desconexión / reconexión. */
    alertEmailSent: { type: Boolean, default: false },
    telegramAlertSent: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Connection', connectionSchema);
