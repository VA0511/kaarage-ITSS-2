// Screen transition diagram (画面遷移図). Single source of truth for navigation:
// the router only allows the global navigation targets and the edges listed here.
//
//   Header (mọi màn hình) ──▶ S01 Trang chủ · S02 Tra cứu · S03 Ôn tập · S06 Mẫu câu · S04 Diễn đạt
//
//   S01 Trang chủ ──Thêm từ cá nhân──▶ S07 Thêm từ
//                 ──Từ lưu gần đây───▶ S08 Chi tiết ──Quay lại──▶ S01
//   S02 Tra cứu   ──Xem chi tiết─────▶ S08 Chi tiết ──Quay lại──▶ S02
//                 ──Thêm từ cá nhân──▶ S07
//   S03 Ôn tập    ──Xem chi tiết─────▶ S08 Chi tiết ──Quay lại──▶ S03
//   S04 Diễn đạt  ──Nhấn Xem gợi ý───▶ S05 Gợi ý    ──Nhấn Thử lại──▶ S04

export const START_SCREEN = 'S01';

export const SCREEN_TITLES = {
  S01: 'Trang chủ',
  S02: 'Tra cứu',
  S03: 'Ôn tập',
  S04: 'Diễn đạt',
  S05: 'Gợi ý',
  S06: 'Mẫu câu',
  S07: 'Thêm từ cá nhân',
  S08: 'Chi tiết thuật ngữ'
};

// Reachable from every screen through the header.
export const GLOBAL_TARGETS = ['S01', 'S02', 'S03', 'S04', 'S06'];

export const TRANSITIONS = {
  S01: { S07: 'Thêm từ cá nhân', S08: 'Xem chi tiết' },
  S02: { S07: 'Thêm từ cá nhân', S08: 'Xem chi tiết' },
  S03: { S08: 'Xem chi tiết' },
  S04: { S05: 'Nhấn Xem gợi ý' },
  S05: {},
  S06: {},
  S07: {},
  S08: {}
};
