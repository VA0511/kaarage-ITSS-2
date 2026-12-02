// Subjects (môn học) and topics (chủ đề) used to classify and filter terms.

export const ALL_LESSONS = 'all';
export const ALL_TOPICS = 'all';
export const NOTE_LESSON = 'note';

export const LESSONS = [
  {
    id: 'itss09',
    label: 'ITSS Bài 09',
    topics: [
      { id: 'ui', label: 'Thiết kế trải nghiệm' },
      { id: 'validation', label: 'Kiểm chứng sản phẩm' },
      { id: 'communication', label: 'Giao tiếp' }
    ]
  },
  {
    id: 'dbnet',
    label: 'CSDL & Mạng',
    topics: [
      { id: 'db-design', label: 'Thiết kế CSDL' },
      { id: 'transaction', label: 'Giao dịch & đồng thời' },
      { id: 'network', label: 'Mạng' }
    ]
  },
  {
    id: 'swe',
    label: 'Kỹ thuật phần mềm',
    topics: [
      { id: 'process', label: 'Quy trình phát triển' },
      { id: 'architecture', label: 'Thiết kế & kiến trúc' },
      { id: 'testing', label: 'Kiểm thử' }
    ]
  },
  {
    id: 'algo',
    label: 'CTDL & Giải thuật',
    topics: [
      { id: 'data-structure', label: 'Cấu trúc dữ liệu' },
      { id: 'algorithm', label: 'Giải thuật' }
    ]
  },
  {
    id: 'os',
    label: 'Hệ điều hành',
    topics: [
      { id: 'process-memory', label: 'Bộ nhớ' },
      { id: 'concurrency', label: 'Xử lý đồng thời' }
    ]
  },
  {
    id: 'sec',
    label: 'An toàn thông tin',
    topics: [
      { id: 'crypto', label: 'Mã hóa' },
      { id: 'defense', label: 'Phòng thủ hệ thống' }
    ]
  }
];

export const LESSON_FILTERS = [{ id: ALL_LESSONS, label: 'Tất cả' }, ...LESSONS];

export function findLesson(id) {
  return LESSONS.find((lesson) => lesson.id === id);
}

export function findTopic(lessonId, topicId) {
  return findLesson(lessonId)?.topics.find((topic) => topic.id === topicId);
}
