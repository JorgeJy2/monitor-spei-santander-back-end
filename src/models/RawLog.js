const mongoose = require('mongoose');

const rawLogSchema = new mongoose.Schema(
  {
    document: { type: mongoose.Schema.Types.Mixed, required: true },
    httpStatus: { type: Number },
    contentType: { type: String },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

rawLogSchema.index({ createdAt: -1 });

module.exports = mongoose.model('RawLog', rawLogSchema);
