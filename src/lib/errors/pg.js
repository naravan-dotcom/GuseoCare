const PG_ERROR_MESSAGES = {
  '23505': 'Data yang sama sudah ada. Gunakan nilai lain.',
  '23001': 'Data tidak dapat diproses karena masih terhubung dengan data lain.',
  '23503': 'Data tidak dapat diproses karena masih terhubung dengan data lain.',
  '23514': 'Nilai data tidak memenuhi aturan yang berlaku.',
  '23502': 'Data wajib tidak boleh kosong.',
  '22P02': 'Format data tidak valid.',
};

export function mapDbErrorToMessage(error) {
  return PG_ERROR_MESSAGES[error?.code] || null;
}
