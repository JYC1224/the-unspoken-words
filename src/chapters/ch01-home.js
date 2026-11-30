export const home = {
  columns: 24,
  rows: 18,
  tileSize: 28,
  start: [11, 5],
  zones: {
    A: { label: "主角臥室", rect: [7, 1, 9, 6], map: [45, 13] },
    B: { label: "走廊", rect: [7, 8, 9, 3], map: [45, 39] },
    C: { label: "浴室", rect: [1, 6, 5, 5], map: [14, 39] },
    D: { label: "餐廳", rect: [7, 12, 9, 5], map: [45, 65] },
    E: { label: "客廳", rect: [17, 8, 6, 5], map: [78, 65] },
    F: { label: "玄關", rect: [17, 14, 6, 3], map: [78, 89] },
  },
  doors: {
    BEDROOM_HALL: { between: ["A", "B"], tile: [11, 7], owner: "B", axis: "vertical" },
    HALL_BATH: { between: ["B", "C"], tile: [6, 9], owner: "B", axis: "horizontal" },
    HALL_DINING: { between: ["B", "D"], tile: [12, 11], owner: "B", axis: "vertical" },
    DINING_LIVING: { between: ["D", "E"], tile: [16, 12], owner: "D", axis: "horizontal" },
    LIVING_ENTRY: { between: ["E", "F"], tile: [19, 13], owner: "E", axis: "vertical" },
    SHORTCUT_HALL_LIVING: {
      between: ["B", "E"], tile: [16, 9], owner: "B", axis: "horizontal",
      title: "側門捷徑", cost: 1, at: { B: [15, 9], E: [17, 9] },
      hint: "整理滑門旁的雜物，就能讓走廊和客廳直接相通，省去繞經餐廳的一次跨區。",
    },
  },
  furniture: {
    desk: [8, 2, 5, 2],
    bed: [13, 2, 2, 3],
    medicineCabinet: [2, 7, 1, 2],
    sink: [4, 7, 1, 1],
    diningTable: [9, 13, 3, 2],
    diningCabinet: [8, 16, 2, 1],
    sideTable: [21, 9, 1, 1],
    sofa: [19, 11, 3, 1],
    bag: [18, 16, 1, 1],
    entryTable: [20, 15, 2, 1],
  },
  containers: {
    NODE_DRAWER: {
      title: "書桌抽屜", tile: [10, 3], at: [10, 4],
      hint: "抽屜裡有日記、夾在裡面的草稿，還有一個眼罩。", contents: ["OBJ_DIARY"],
    },
    NODE_CABINET: {
      title: "浴室醫藥櫃", tile: [2, 8], at: [3, 8],
      hint: "櫃子裡可能有平時使用的照顧用品。", contents: ["OBJ_MEDKIT"],
    },
  },
};
