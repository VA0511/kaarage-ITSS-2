// Input fields for personal entries (S07). This is the data definition that the
// save / edit / delete logic will use once it is implemented.

export const ENTRY_TYPES = [
  {
    id: 'word',
    label: 'Từ vựng',
    fields: [
      { name: 'headword', label: 'Từ tiếng Nhật', required: true, lang: 'ja', placeholder: '例：仮想化', maxLength: 100 },
      { name: 'reading', label: 'Cách đọc', lang: 'ja', placeholder: 'かそうか', maxLength: 100 },
      { name: 'meaning', label: 'Nghĩa tiếng Việt', required: true, placeholder: 'Ảo hóa', maxLength: 200 },
      { name: 'hanViet', label: 'Âm Hán Việt', placeholder: 'GIẢ TƯỞNG HÓA', maxLength: 100 },
      { name: 'subject', label: 'Môn học', type: 'subject' },
      { name: 'example', label: 'Câu ví dụ', type: 'textarea', lang: 'ja', maxLength: 300 },
      { name: 'memo', label: 'Ghi chú', type: 'textarea', maxLength: 500 }
    ]
  },
  {
    id: 'grammar',
    label: 'Cấu trúc tiếng Nhật',
    fields: [
      { name: 'pattern', label: 'Cấu trúc', required: true, lang: 'ja', placeholder: '例：〜に基づいて', maxLength: 100 },
      { name: 'connection', label: 'Cách kết hợp', placeholder: 'N + に基づいて', maxLength: 150 },
      { name: 'meaning', label: 'Ý nghĩa', required: true, placeholder: 'Dựa trên…', maxLength: 200 },
      { name: 'example', label: 'Câu ví dụ', type: 'textarea', lang: 'ja', maxLength: 300 },
      { name: 'exampleVi', label: 'Dịch câu ví dụ', type: 'textarea', maxLength: 300 },
      { name: 'memo', label: 'Ghi chú', type: 'textarea', maxLength: 500 }
    ]
  }
];
