import { dialogue } from "./ch01-dialogue.js";
import { home } from "./ch01-home.js";
import { closeUps, noticePuzzle } from "./ch01-scenes.js";

const evidence = (title, summary, lines, category = "information", privateRecord = false) =>
  ({ title, summary, lines, category, privateRecord });
const item = (title, summary) => ({ title, summary, lines: [summary], category: "item" });
const fragment = (letter) => ({ title: "通知單碎片 " + letter, summary: "可以在餐桌拼接。", category: "fragment" });

export const ch01 = {
  id: "CH01",
  version: "3.0.0",
  title: "來不及說的委屈",
  age: 15,
  date: "6 月 12 日 · 星期五",
  time: "19:40",
  place: "記憶中的家",
  room: home,
  dialogue,
  closeUps,
  puzzle: noticePuzzle,
  deepLimit: 2,
  investigationLimit: 2,
  explorationGoal: "探索家中，找出可能幫助今晚對話的資訊。",
  intro: [
    "今天社團活動結束後，我在回家途中摔倒了。",
    "去診所處理完傷口，本來以為回家就可以好好休息。",
    "但媽媽看到我受傷，第一句話卻是：「怎麼又這麼不小心？」",
    "我知道她可能是在擔心我，但心裡還是有點難受。",
    "等一下應該還要和媽媽談談。先整理一下今天的事情吧。",
  ],

  objects: {
    OBJ_PHONE: { title: "手機", tile: [8, 2], at: [8, 4], closeUp: "phone", verb: "查看手機" },
    NODE_DRAWER: { title: "書桌抽屜", tile: [10, 3], at: [10, 4], closeUp: "drawer", verb: "查看抽屜" },
    OBJ_DIARY: { title: "日記", tile: [12, 3], at: [12, 4], group: "diary", awards: ["I_DIARY_FEELING"], deep: "DEEP_DIARY" },
    OBJ_PHOTO: { title: "家庭照片", tile: [8, 7], at: [8, 8], group: "photo", awards: ["I_PHOTO_NOTE"] },
    OBJ_MEDKIT: { title: "浴室醫藥櫃", tile: [2, 8], at: [3, 8], group: "care", awards: ["I_CARE_AVAILABLE"], verb: "檢查醫藥櫃" },
    OBJ_RECEIPT: { title: "診所收據", tile: [9, 13], at: [9, 12], group: "clinic", awards: ["I_CLINIC_TREATMENT"], deep: "DEEP_CLINIC" },
    OBJ_HEADPHONE: { title: "耳機", tile: [21, 9], at: [21, 10], group: "headphones", awards: ["ITEM_HEADPHONES", "I_QUIET_AVAILABLE"] },
    OBJ_BAG: { title: "書包", tile: [18, 16], at: [18, 15], closeUp: "backpack", verb: "檢查書包" },
    NODE_TABLE: { title: "餐桌", tile: [11, 14], at: [11, 15], closeUp: "table", verb: "檢查餐桌" },
    OBJ_MOTHER: { title: "媽媽", tile: [21, 12], at: [20, 12], verb: "與媽媽談話" },
    NODE_BED: { title: "床鋪", tile: [13, 4], at: [13, 5], hint: "你可以先在床邊坐一下。" },
    NODE_DOOR: { title: "玄關門", tile: [20, 17], at: [20, 16], hint: "回家時，你在這裡換了鞋。" },
    NODE_TRAY: { title: "玄關置物區", tile: [21, 15], at: [21, 16], hint: "置物區放著家裡的鑰匙。" },
  },

  records: {
    ITEM_CHARGER: item("充電線", "可以恢復沒電的手機。"),
    ITEM_PHONE: item("手機", "可從背包查看訊息。"),
    ITEM_HEADPHONES: item("耳機", "想先保留安靜空間時可以使用。"),
    FRAGMENT_A: fragment("A"), FRAGMENT_B: fragment("B"), FRAGMENT_C: fragment("C"), FRAGMENT_D: fragment("D"),
    I_PHONE_NOTICE: evidence("事前報備紀錄", "16:10｜事先說明社團行程。", ["6 月 12 日 16:10｜你：今天社團有活動，可能五點多才會回家。"]),
    I_PHONE_INJURY: evidence("受傷與預計就醫的訊息", "17:25｜說明受傷，打算去診所。", ["17:25｜你：剛剛摔倒了，我先去診所處理一下。", "17:31｜媽媽：怎麼又這麼不小心？"]),
    I_CLUB_SCHEDULE: evidence("社團活動通知單", "活動時間是 15:30–17:00。", ["6 月 12 日，星期五。", "活動時間｜15:30–17:00", "活動安排｜放學後社團活動。"]),
    I_CLINIC_TREATMENT: evidence("診所就醫紀錄", "17:40｜在診所接受傷口處置。", ["6 月 12 日 17:40", "右膝擦傷，已接受處置。", "就醫費用｜NT$200"]),
    I_DIARY_FEELING: evidence("日記中的感受", "希望回家時先有人問自己還好不好。", ["今天摔倒的時候，我真的很痛。", "回到家後，我本來希望媽媽先問我還好不好。", "可是她第一句話卻是說我怎麼又這麼不小心。", "我其實不是不想聽她說，只是希望她可以先關心我一下。"], "information", true),
    I_PHOTO_NOTE: evidence("家庭照片與備註", "想像以前那樣先被關心。", ["這是以前全家一起出遊的照片。", "照片旁的短句：希望像以前一樣，受傷的時候可以先被關心。"]),
    I_CARE_AVAILABLE: evidence("家中的照顧用品", "醫藥櫃裡有平常用的照顧用品。", ["醫藥櫃裡放著家中備用的照顧用品。"]),
    I_QUIET_AVAILABLE: evidence("可以留一點安靜空間", "可以戴耳機先休息。", ["平時會戴上這副耳機，在家裡安靜坐一會兒。"]),
    I_FRIEND_PERSPECTIVE: evidence("朋友的另一種觀點", "可能是在擔心，自己的感受也值得說。", ["朋友：她可能是擔心你，但你也可以告訴她你現在的感受。"]),
    I_FRIEND_SUPPORT: evidence("朋友願意提供支持", "如果需要，可以傳訊息問朋友。", ["朋友：可以啊，有需要再跟我說。"]),
    D_PHONE_ACK: evidence("媽媽當時的回覆", "16:12｜媽媽回覆了報備。", ["6 月 12 日 16:12｜媽媽：好，路上小心。"], "deep"),
    D_CLINIC_CARE: evidence("完整傷口處置紀錄", "診所已清潔並包紮，附有照顧提醒。", ["右膝擦傷，已清潔並包紮。", "收據後附有診所的照顧提醒。"], "deep"),
    D_DIARY_NEED: evidence("整理後的需要", "先被關心，休息後願意再談安全。", ["我希望先得到關心，而不是立刻被責備。", "等我休息好之後，我願意再一起討論安全的問題。"], "deep", true),
    D_FRIEND_TIME: evidence("已確認的朋友時段", "20:00｜朋友有十分鐘。", ["朋友：我晚上八點有空，可以先陪你聊十分鐘。"], "deep"),
    C_MOTHER_SCHEDULE: evidence("媽媽原先理解的放學時間", "她以為四點多放學，想不起報備。", ["媽媽以為四點多就放學，也不記得收到訊息。"], "conversation"),
    C_MOTHER_INJURY: evidence("媽媽對傷勢的擔心", "她擔心傷口沒有先處理。", ["看到膝蓋受傷，她擔心你沒有先處理。"], "conversation"),
    C_MOTHER_CONCERN: evidence("媽媽擔心的事情", "她想到下次如果傷得更嚴重怎麼辦。", ["媽媽看到傷口，第一個想到的是萬一下次更嚴重怎麼辦。"], "conversation"),
    C_MOTHER_AVAILABLE: evidence("媽媽稍後有空", "20:30 後會在家。", ["媽媽：八點半之後可以，我到時候會在家。"], "conversation"),
  },

  deep: {
    DEEP_PHONE: { title: "核對手機原始對話", prompt: "確認媽媽當時是否有回覆報備訊息。", requires: ["I_PHONE_NOTICE"], reward: "D_PHONE_ACK", closeUp: "phone" },
    DEEP_CLINIC: { title: "整理完整就醫紀錄", prompt: "確認收據附帶的處置及照顧紀錄。", requires: ["I_CLINIC_TREATMENT"], reward: "D_CLINIC_CARE", object: "OBJ_RECEIPT" },
    DEEP_DIARY: { title: "整理想表達的需求", prompt: "翻看日記，試著把自己的需要說具體。", requires: ["I_DIARY_FEELING"], reward: "D_DIARY_NEED", object: "OBJ_DIARY" },
    DEEP_FRIEND: { title: "確認朋友的聯絡時段", prompt: "確認朋友今晚什麼時候可以陪你聊聊。", either: ["I_FRIEND_PERSPECTIVE", "I_FRIEND_SUPPORT"], reward: "D_FRIEND_TIME", closeUp: "phone" },
  },

  investigationTargets: {
    phone: { title: "查找手機報備紀錄", hint: "回到臥室查看手機。沒電時，可以先找充電線。", rewards: ["I_PHONE_NOTICE", "I_PHONE_INJURY"] },
    club: { title: "還原社團活動通知單", hint: "可以檢查玄關的書包與餐廳的桌面。", rewards: ["I_CLUB_SCHEDULE"] },
    clinic: { title: "尋找就醫紀錄", hint: "檢查餐廳放著的收據。", rewards: ["I_CLINIC_TREATMENT"] },
    diary: { title: "回看自己的日記", hint: "日記在臥室的書桌上。", rewards: ["I_DIARY_FEELING"] },
    photo: { title: "查看家庭照片", hint: "看看走廊照片旁的備註。", rewards: ["I_PHOTO_NOTE"] },
    care: { title: "確認家裡的照顧用品", hint: "檢查浴室的醫藥櫃。", rewards: ["I_CARE_AVAILABLE"] },
    headphones: { title: "找可以安靜休息的物件", hint: "看看客廳沙發旁。", rewards: ["I_QUIET_AVAILABLE"] },
    friend: { title: "聯絡朋友", hint: "使用背包裡的手機，回覆朋友的訊息。", requires: ["I_PHONE_NOTICE"], either: ["I_FRIEND_SUPPORT", "I_FRIEND_PERSPECTIVE"] },
  },

  crossroads: {
    title: "朋友傳來訊息",
    scene: "phone", trigger: "I_PHONE_NOTICE", target: "friend",
    line: "聽說你今天摔倒了，還好嗎？你媽媽知道這件事了嗎？",
    choices: {
      PERSPECTIVE: { label: "問問朋友的看法", line: "她一看到我就開始責備我，我不知道怎麼跟她說。", reward: "I_FRIEND_PERSPECTIVE" },
      SUPPORT: { label: "尋求朋友的支持", line: "我想先整理一下，晚點可以找你聊嗎？", reward: "I_FRIEND_SUPPORT" },
    },
  },

  invitation: {
    sources: ["I_PHONE_NOTICE", "I_DIARY_FEELING", "I_CLINIC_TREATMENT", "I_CLUB_SCHEDULE"],
    at: "OBJ_MOTHER",
    line: "等你準備好了，我想跟你談談今天的事情。",
  },
  ending: {
    at: [10, 4],
    title: "回到書桌前",
    outcome: {
      completed: "今天，我整理清楚了自己的經歷，也試著說出了自己的需求。",
      partial: "有些事情說清楚了，有些話可能還需要更多時間。",
      incomplete: "今天有些話依然沒有說出口，但我仍然可以把這段經歷記下來。",
    },
    lines: [
      "今天的事情，也許還沒有完全解決。",
      "我開始知道，有些誤解需要透過說明才能慢慢釐清。",
      "但有些感受，不需要先證明自己沒有做錯，才值得被聽見。",
      "我想把今天的事情記下來。",
    ],
  },
  memory: { id: "MEMORY_CH01", title: "15 歲的記憶｜傾聽", summary: "在想要被理解以前，我也可以先聽見自己的感受。" },
};
