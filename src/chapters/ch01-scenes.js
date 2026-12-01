import { backpackArt, drawerArt, noticeArt, phoneArt, tableArt } from "./ch01-illustrations.js";

const head = (title, place, guide, hints, art, actions) => ({ title, place, guide, hints, art, actions });
const flag = (key) => (ctx) => ctx.flag(key);
const absent = (key) => (ctx) => !ctx.flag(key);
const visible = (key, item) => (ctx) => ctx.flag(key) && !ctx.has(item);

export const noticePuzzle = {
  width: 1000,
  height: 535,
  origin: [356, 140],
  tolerance: 33,
  scene: "table",
  group: "club",
  reward: "I_CLUB_SCHEDULE",
  art: noticeArt,
  pieces: {
    FRAGMENT_A: { name: "A", center: [72, 66], start: [180, 142], angle: 90,
      shape: "M0 0H145L136 31 159 60 130 90 150 132 108 120 73 149 42 118 0 132Z" },
    FRAGMENT_B: { name: "B", center: [216, 66], start: [812, 155], angle: 180,
      shape: "M145 0H288V132L247 152 216 125 185 148 150 132 130 90 159 60 136 31Z" },
    FRAGMENT_C: { name: "C", center: [72, 198], start: [185, 383], angle: 270,
      shape: "M0 132L42 118 73 149 108 120 150 132 166 169 136 196 155 224 145 264H0Z" },
    FRAGMENT_D: { name: "D", center: [216, 198], start: [819, 385], angle: 0,
      shape: "M150 132L185 148 216 125 247 152 288 132V264H145L155 224 136 196 166 169Z" },
  },
};

export const closeUps = {
  drawer: head("書桌抽屜", "臥室", "查看把手和抽屜裡的東西。",
    ["抽屜裡似乎有東西被筆盒擋住了。", "打開抽屜後，點筆盒把它移開。"], drawerArt, {
      handle: { label: "打開抽屜", at: [407, 262, 183, 76], group: "phone", toggle: "drawerOpen", when: absent("drawerOpen"), feedback: "抽屜打開了。筆盒後面好像還有東西。" },
      closeDrawer: { label: "關上抽屜", at: [407, 421, 183, 56], group: "phone", toggle: "drawerOpen", when: flag("drawerOpen") },
      case: { label: "移開筆盒", at: [377, 218, 211, 112], group: "phone", marks: { pencilCaseMoved: true }, when: (ctx) => ctx.flag("drawerOpen") && !ctx.flag("pencilCaseMoved"), feedback: "筆盒移開了，下面有一條充電線。" },
      cable: { label: "拿起充電線", at: [394, 248, 177, 103], group: "phone", awards: ["ITEM_CHARGER"], when: (ctx) => ctx.flag("drawerOpen") && visible("pencilCaseMoved", "ITEM_CHARGER")(ctx), feedback: "獲得充電線。可以讓手機重新亮起。" },
    }),
  phone: { ...head("手機", "臥室書桌", (ctx) => ctx.flag("phoneOn") ? "點手機畫面讀取訊息。" : "手機沒電了。找到充電線後，先選道具再點手機。",
    ["附近的抽屜也許有能充電的東西。", "拿到充電線後，在道具欄選取它，再點手機。"], phoneArt, {
      charge: { label: "為手機充電", at: [355, 48, 287, 431], group: "phone", requiresItem: "ITEM_CHARGER", when: absent("phoneOn"),
        marks: { phoneOn: true }, awards: ["ITEM_PHONE"], feedback: "手機亮起來了。點畫面上的訊息摘要。", noItem: "手機沒電了。可以先檢查書桌抽屜，找到充電線再使用。" },
      records: { label: "查看手機訊息摘要", at: [392, 135, 216, 169], group: "phone", when: flag("phoneOn"),
        awards: ["I_PHONE_NOTICE", "I_PHONE_INJURY"], read: ["I_PHONE_NOTICE", "I_PHONE_INJURY"], deep: "DEEP_PHONE", feedback: "已整理手機裡的報備與受傷訊息。" },
      friends: { label: "查看朋友的訊息", at: [392, 320, 216, 78], when: flag("phoneOn"), intent: "friends" },
    }), portableItem: "ITEM_PHONE" },
  backpack: head("玄關的書包", "玄關", "檢查課本和書包的內側夾層。",
    ["可能有紙夾在課本或內側口袋下方。", "移開課本，再點內側夾層的拉鍊。可以到餐桌找其他部分。"], backpackArt, {
      unzip: { label: "打開書包", at: [306, 91, 400, 267], group: "club", toggle: "bagOpen", when: absent("bagOpen") },
      book: { label: "移開課本", at: [372, 98, 207, 162], group: "club", when: (ctx) => ctx.flag("bagOpen") && !ctx.flag("bookMoved"), marks: { bookMoved: true }, feedback: "課本底下夾著一張撕裂的紙。" },
      pocket: { label: "開關內側夾層", at: [356, 269, 292, 33], group: "club", when: flag("bagOpen"), toggle: "pocketOpen" },
      fragmentA: { label: "拿起課本下的碎片", at: [376, 152, 148, 102], group: "club", when: (ctx) => ctx.flag("bagOpen") && visible("bookMoved", "FRAGMENT_A")(ctx),
        awards: ["FRAGMENT_A"], feedback: "發現破損的社團活動通知單。也許其他部分還在家中。" },
      fragmentB: { label: "拿起夾層裡的碎片", at: [471, 302, 141, 78], group: "club", when: (ctx) => ctx.flag("bagOpen") && visible("pocketOpen", "FRAGMENT_B")(ctx),
        awards: ["FRAGMENT_B"], feedback: "取得夾層裡的通知單碎片。" },
    }),
  table: head("餐桌上的紙張", "餐廳", "翻看散落的紙張。可以在桌墊上拼接找到的碎片。",
    ["注意紙張邊緣和文字方向。", "移開購物清單及旁邊的紙。拼組時，日期在上半部。"], tableArt, {
      shopping: { label: "移開購物清單", at: [159, 95, 193, 175], group: "club", when: absent("shoppingMoved"), marks: { shoppingMoved: true }, feedback: "購物清單下面藏著一片紙。" },
      paper: { label: "翻開散落的紙", at: [720, 193, 200, 178], group: "club", when: absent("paperMoved"), marks: { paperMoved: true }, feedback: "紙堆下露出另一塊撕裂的邊角。" },
      fragmentC: { label: "拿起清單下的碎片", at: [150, 164, 151, 113], group: "club", when: visible("shoppingMoved", "FRAGMENT_C"), awards: ["FRAGMENT_C"], feedback: "取得餐桌上的通知單碎片。" },
      fragmentD: { label: "拿起紙堆下的碎片", at: [734, 162, 148, 126], group: "club", when: visible("paperMoved", "FRAGMENT_D"), awards: ["FRAGMENT_D"], feedback: "取得紙堆下的通知單碎片。" },
      board: { label: "在桌墊上拼接碎片", at: [351, 130, 300, 290], group: "club", intent: "board" },
    }),
};
