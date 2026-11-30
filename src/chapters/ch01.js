import { situation } from "./ch01-situation.js";
import { home } from "./ch01-home.js";

export const ch01 = {
  id: "CH01",
  version: "3.0.0",
  title: "來不及說的委屈",
  age: 15,
  date: "6 月 12 日",
  time: "星期五 · 傍晚",
  place: "記憶中的家",
  initialAP: 5,
  memoryTarget: 2,
  movesPerTurn: 2,
  room: home,
  situation,
  explorationGoal: "尋找可能幫助自己整理今天經歷的資訊與資源。",

  intro: [
    "社團結束後，你在回家路上摔傷膝蓋，先到診所包紮。",
    "母親一見你就責怪你不小心。你只希望她先問一句「還好嗎」。",
    "你回到房間，想先找些線索，整理今天的經歷。",
  ],

  objects: {
    OBJ_PHONE: {
      title: "手機", tile: [8, 2], at: [8, 4], cost: 1, rewards: ["E_PHONE"],
      hint: "螢幕上還留著你今天傳給家人的訊息。",
      lines: [
        "16:10｜你：今天有社團活動，可能五點多才回家。",
        "17:25｜你：回家路上摔傷了，我先去診所。",
        "18:25｜媽媽：八點半回來先收東西。晚點想坐下來講的話，我出門前跟我說一聲，九點我可以留十分鐘。",
      ],
    },
    OBJ_DIARY: {
      title: "日記與草稿", tile: [10, 3], at: [10, 4], container: "NODE_DRAWER",
      cost: 2, memory: 1, rewards: ["M_DIARY", "R_EYE_MASK"],
      hint: "折起的草稿夾在日記裡，旁邊還有一個休息用的眼罩。",
      lines: ["我知道她可能是在擔心我，但我希望她先問我還好不好。", "我想先安靜坐一下，等自己準備好了，再決定怎麼說。", "抽屜裡有平常休息用的眼罩。"],
    },
    OBJ_PHOTO: {
      title: "家庭照片", tile: [8, 7], at: [8, 8], cost: 1, memory: 1, rewards: ["M_PHOTO"],
      hint: "出遊照片旁邊貼了一張你今天寫的短句。",
      lines: ["這是以前全家一起出遊的照片。", "我也希望今天能像以前一樣，先被問一句還好嗎？"],
    },
    OBJ_MEDKIT: {
      title: "醫藥箱", tile: [2, 8], at: [3, 8], container: "NODE_CABINET", cost: 1, rewards: ["R_MEDKIT"],
      hint: "家裡常用的簡單照顧用品收在這裡。",
      lines: ["家中備有照顧傷口用的用品。", "可以依照既有的照顧安排，先為自己留一點休息時間。"],
    },
    OBJ_RECEIPT: {
      title: "診所收據", tile: [9, 13], at: [9, 12], cost: 1, rewards: ["E_RECEIPT"],
      hint: "餐桌上有一張今天的診所紀錄。",
      lines: ["6 月 12 日，17:40。", "右膝擦傷已清潔並包紮。"],
    },
    OBJ_HEADPHONE: {
      title: "耳機", tile: [21, 9], at: [21, 10], cost: 1, rewards: ["R_MUSIC"],
      hint: "沙發旁的耳機可以留出一點安靜空間。",
      lines: ["平時會用這副耳機靜下來。客廳沒人時，也可以在沙發休息。"],
    },
    OBJ_BAG: {
      title: "書包", tile: [18, 16], at: [18, 15], cost: 1, rewards: ["E_NOTICE", "E_SCHEDULE"],
      hint: "書包裡應該還有社團通知和今天的行程紀錄。",
      lines: ["社團活動通知｜15:30–17:00。", "個人行程｜社團結束後，在回家途中受傷。"],
    },
    NODE_BED: {
      title: "床鋪", tile: [13, 4], at: [13, 5], hint: "可以在床邊坐一下。",
    },
    NODE_DOOR: {
      title: "玄關門", tile: [20, 17], at: [20, 16], hint: "回家時，你在這裡換了鞋。",
    },
    NODE_TABLE: {
      title: "餐桌", tile: [11, 14], at: [11, 15], hint: "餐桌還空著一角。",
    },
    NODE_SOFA: {
      title: "沙發", tile: [19, 11], at: [19, 12], hint: "沙發邊擱著一個靠墊。",
    },
    NODE_TRAY: {
      title: "玄關置物區", tile: [21, 15], at: [21, 16], hint: "從玄關進來就看得見置物盤。",
    },
  },

  crossroads: {
    title: "朋友傳來訊息",
    afterExplorations: 2,
    line: "聽說你受傷了，還好嗎？我晚上八點有空，可以聊十分鐘。",
    choices: {
      REPLY: { label: "確認聯絡安排", cost: 1, rewards: ["I_FRIEND_TIME"], effect: "已確認朋友 20:00 可聊十分鐘。" },
      LATER: { label: "稍後再回覆", cost: 0, effect: "保留剩餘探索點數。" },
    },
  },

  shift: {
    lines: ["我等一下要出門，晚上八點半回來。", "我一直想說，那時候我只是想先被問一句還好嗎。也許今晚可以讓媽媽知道。"],
    reasons: { ap: "探索點數耗盡", memory: "收集到兩份關鍵記憶", unaffordable: "剩餘點數無法再探索物件" },
  },

  ending: {
    at: [10, 4],
    title: "回到書桌前",
    outcome: {
      completed: "今晚，媽媽知道你受傷後想先被關心。",
      partial: "你整理了一些事。還沒傳達的話，可以留到下一次。",
      incomplete: "今晚的話還沒有說出口。這段經歷仍值得被保留。",
    },
    lines: [
      "今天的事情，也許還沒有完全解決。",
      "有些話需要時間，才能慢慢整理清楚。",
      "你把今天的經歷留了下來。",
      "這段記憶，將陪伴你走向下一個階段。",
    ],
  },
  memory: {
    id: "MEMORY_CH01", title: "留下的訊息",
  },
};
