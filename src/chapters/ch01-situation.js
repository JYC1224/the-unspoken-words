const paper = "TASK_NOTE_CH01";
const feelings = ["diary", "photo"];

function heardNeeds({ facts }, aid) {
  if (aid === "diary") return "我希望你先問我的膝蓋還痛不痛，再跟我談回家的事。";
  if (aid === "photo") return "我希望你像以前那樣，先問我一句「還好嗎」，讓我慢慢說。";
  if (facts.rehearsal) return "下次我受傷回來，可以先讓我說一下膝蓋怎麼樣嗎？";
  return null;
}

function canTalk({ turn, facts }) {
  return turn === 3 && !facts.booked ? "自然的談話空檔只在 20:30。今晚沒有約到 21:00 的時間。" : null;
}

const factReply = {
  phone: { fact: "notice", line: "我看到 16:10 的訊息了。原來你有先說社團的事，是我漏看了。",
    change: "媽媽確認你事先有說明行程。" },
  receipt: { fact: "care", line: "這裡寫著 17:40 已經包紮。原來你有先去處理傷口。",
    change: "媽媽確認你回家前已接受處置。" },
  bag: { fact: "timeline", line: "照通知上的時間，你是社團結束後回家路上摔倒的。原來是這樣。",
    change: "活動和受傷的先後說清楚了。就醫與報備仍缺少可以確認的紀錄。" },
  none: { fact: "spoken", line: "我聽到了。剛剛一下子以為你什麼都沒跟我說。",
    change: "媽媽聽完了口頭經過，對報備和傷口的誤會還沒有確認。" },
};

function cleared(facts) {
  return facts.fact === "notice" || facts.fact === "care";
}

export const situation = {
  startScene: "entry",
  initial: { booked: false, note: null, rehearsal: null, fact: null, conveyed: false, specific: false, exchange: false, reply: false },
  scenes: {
    entry: { id: "entry", title: "玄關", zone: "F", position: [19, 15], mother: [20, 16] },
    bedroom: { id: "bedroom", title: "臥室書桌", zone: "A", position: [10, 4] },
    rest: { id: "rest", title: "臥室床邊", zone: "A", position: [13, 5] },
    phone: { id: "phone", title: "手機訊息", zone: "A", position: [8, 4] },
    living: { id: "living", title: "客廳", zone: "E", position: [19, 12], mother: [21, 12] },
  },
  timeline: [
    { label: "出門前", time: "19:30–20:00", hint: "媽媽要出門，現在適合先做準備。",
      situation: "媽媽在玄關換鞋，手裡拿著鑰匙。出門前只能說幾句話。" },
    { label: "剛回家", time: "20:30", hint: "媽媽剛回家，有空聽一件事。",
      situation: "媽媽把鑰匙放到玄關。趁收拾之前，她可以先聽你說一件事。" },
    { label: "休息前", time: "21:00", hint: "她準備休息，先前留好的時間或提問仍然有效。",
      situation: "媽媽準備休息。還沒交出去的話，也可以留在玄關。" },
  ],

  clues: {
    I_PHONE_NOTICE: { inventory: "E_PHONE", object: "OBJ_PHONE", icon: "☎", label: "手機紀錄", summary: "16:10｜已告知社團行程" },
    I_PHONE_INJURY: { inventory: "E_PHONE", object: "OBJ_PHONE", icon: "☎", label: "手機紀錄", summary: "17:25｜告知受傷" },
    I_DIARY_NEED: { inventory: "M_DIARY", object: "OBJ_DIARY", icon: "✎", label: "日記與草稿", summary: "希望先得到關心" },
    I_DIARY_REST: { inventory: "R_EYE_MASK", object: "OBJ_DIARY", icon: "▱", label: "抽屜內的眼罩", summary: "備有安靜休息用品" },
    I_PHOTO_NOTE: { inventory: "M_PHOTO", object: "OBJ_PHOTO", icon: "▧", label: "家庭照片", summary: "希望像以前一樣被關心" },
    I_CARE_AVAILABLE: { inventory: "R_MEDKIT", object: "OBJ_MEDKIT", icon: "✚", label: "醫藥箱", summary: "有可用的照顧用品" },
    I_CLINIC_TREATMENT: { inventory: "E_RECEIPT", object: "OBJ_RECEIPT", icon: "▤", label: "診所收據", summary: "17:40｜已完成包紮" },
    I_QUIET_AVAILABLE: { inventory: "R_MUSIC", object: "OBJ_HEADPHONE", icon: "♫", label: "耳機", summary: "可以保留安靜的空間" },
    I_CLUB_SCHEDULE: { inventory: "E_NOTICE", object: "OBJ_BAG", icon: "▤", label: "社團通知", summary: "活動時間｜15:30–17:00" },
    I_PERSONAL_TIMELINE: { inventory: "E_SCHEDULE", object: "OBJ_BAG", icon: "✎", label: "個人行程", summary: "社團結束後在回家途中受傷" },
    I_FRIEND_TIME: { inventory: "I_FRIEND_TIME", icon: "◷", label: "朋友訊息", summary: "20:00｜可聊 10 分鐘", lines: ["朋友確認今晚八點有空，可以聊十分鐘。"] },
  },

  resources: {
    phone: { title: "手機紀錄", requires: ["E_PHONE"], object: "OBJ_PHONE",
      summary: "16:10 有報備。媽媽曾說想晚點聊要先開口。",
      use: "可確認事先報備，也提供出門前約時間的線索。" },
    receipt: { title: "診所收據", requires: ["E_RECEIPT"], object: "OBJ_RECEIPT",
      summary: "17:40 已處理膝蓋傷口。", use: "可確認回家前已就醫。" },
    diary: { title: "日記與草稿", requires: ["M_DIARY"], object: "OBJ_DIARY",
      summary: "希望被問到膝蓋怎麼樣，然後再談行程。", use: "可把希望怎麼被對待說清楚。" },
    photo: { title: "照片旁的短句", requires: ["M_PHOTO"], object: "OBJ_PHOTO",
      summary: "希望像那張照片一樣，先被問一句還好嗎。", use: "可帶出先關心、再聽完的需求。" },
    medkit: { title: "醫藥箱", requires: ["R_MEDKIT"], object: "OBJ_MEDKIT",
      summary: "已備有平常用的照顧用品。", use: "整理自己時，能把希望對方先怎麼關心說具體。" },
    mask: { title: "眼罩", requires: ["R_EYE_MASK"], object: "OBJ_DIARY",
      summary: "可以先留出安靜的時間。", use: "整理自己時，可練習用一句問題把對話接下去。" },
    music: { title: "耳機", requires: ["R_MUSIC"], object: "OBJ_HEADPHONE",
      summary: "可以用熟悉的聲音安定下來。", use: "整理自己時，可練習用一句問題把對話接下去。" },
    bag: { title: "書包行程", requires: ["E_NOTICE", "E_SCHEDULE"], object: "OBJ_BAG",
      summary: "活動結束後，才在回家路上摔傷。", use: "可還原順序，提供事件背景。" },
    friend: { title: "朋友確認的訊息", requires: ["I_FRIEND_TIME"],
      summary: "20:00 可以聊十分鐘。", use: "出門前這一回合還來得及回覆。",
      lines: ["朋友確認晚上八點有空，可以聊十分鐘。"] },
    note: { title: "想說的紙條", requires: [paper], task: true,
      summary: "已經寫好，媽媽還沒看過。", use: "在 20:30 或休息前交給媽媽。",
      lines: ({ facts }) => [facts.note.line, facts.note.request].filter(Boolean) },
  },

  actions: {
    reserve: {
      title: "出門前約個時間", purpose: "請媽媽在 21:00 留下十分鐘。",
      scene: "entry", times: [1], window: "只限媽媽出門前。",
      lock: ({ inventory }) => inventory.has("E_PHONE") ? null : "還沒有看到媽媽說可以事先約時間的訊息。",
      effect: () => ({
        changes: { booked: true }, speaker: "媽媽",
        line: "好，我九點先不休息，留十分鐘給你。回來先讓我把東西放好。",
        change: "21:00 多了一段預留的談話時間。",
      }),
    },
    write: {
      title: "寫下想說的話", purpose: "把被責備時的感受寫成一張紙條。",
      scene: "bedroom", times: [1, 2, 3], window: "寫完還需要一次交付。", aids: feelings,
      effect: (ctx, aid) => {
        const request = heardNeeds(ctx, aid);
        const line = "那時我其實很委屈。我希望你先關心我受傷了沒有。";
        return {
          changes: { note: { line, request } }, add: [paper], line: request ?? line,
          change: ctx.turn === 3 ? "紙條留在背包，今晚已經少一次交付機會。" : "紙條放進背包。媽媽還沒看到，之後可以交給她。",
          missed: ctx.turn === 3 ? "休息前才把紙條寫好。還可以找下一次機會交給媽媽。" : null,
        };
      },
    },
    reflect: {
      title: "想清楚自己要的是什麼", purpose: "先把委屈整理成一句做得到的請求。",
      scene: "rest", times: [1, 2, 3], window: "隨時可做。", aids: ["medkit", "mask", "music"],
      effect: (_, aid) => ({
        changes: { rehearsal: aid ? "question" : "request" },
        line: aid === "medkit" ? "我想要她先看看膝蓋怎麼樣。說完之後，也可以問她最擔心的是什麼。"
          : aid ? "安靜下來以後，我想好第一句話了。說完，我要留一個問題給她。"
            : "我想讓她先問我痛不痛。這比解釋我幾點回來更重要。",
        change: aid ? "表達時可說出具體需求，也能替媽媽留一個回應的問題。" : "表達或寫紙條時，可以說出自己需要的關心。",
      }),
    },
    friend: {
      title: "赴朋友的訊息約定", purpose: "用 20:00 的十分鐘排練要怎麼開口。",
      scene: "phone", times: [1], window: "限已確認的 20:00 時段。",
      lock: ({ inventory }) => inventory.has("I_FRIEND_TIME") ? null : "探索時還沒有和朋友確認八點的時間。",
      effect: () => ({
        changes: { rehearsal: "question" }, speaker: "朋友",
        line: "你可以先說希望被怎麼關心。說完也問她一句，讓她有機會告訴你她在擔心什麼。",
        change: "你練習了具體的請求和一句提問。媽媽也可能想在休息前回應你。",
      }),
    },
    clarify: {
      title: "說明事情經過", purpose: "說清社團、回家路上受傷，以及後來去了哪裡。",
      scene: "living", times: [2, 3], window: "20:30 可談。21:00 需要事先約好。", lock: canTalk,
      show: ({ turn, facts }) => turn === 2 || (turn === 3 && facts.booked),
      aids: ["phone", "receipt", "bag"],
      effect: (ctx, aid) => {
        const reply = factReply[aid ?? "none"];
        return {
          changes: { fact: reply.fact }, speaker: "媽媽", line: reply.line,
          change: reply.change + (ctx.turn === 2 && !ctx.facts.booked ? " 她接著去收東西，剛回家的談話空檔用掉了。" : ""),
          missed: ctx.turn === 2 && !ctx.facts.booked ? "20:30 用來說明經過。休息前沒有預留正式談話的時間。" : null,
        };
      },
    },
    express: {
      title: "親口說出感受", purpose: "告訴媽媽被責備時的委屈，以及你希望被怎麼關心。",
      scene: "living", times: [2, 3], window: "20:30 可談。21:00 需要事先約好。", lock: canTalk,
      aids: feelings,
      effect: (ctx, aid) => {
        const request = heardNeeds(ctx, aid);
        const exchange = ctx.turn === 3 && ctx.facts.booked && cleared(ctx.facts);
        const reply = ctx.turn === 2 && ctx.facts.rehearsal === "question";
        return {
          changes: { conveyed: true, specific: ctx.facts.specific || Boolean(request), exchange: ctx.facts.exchange || exchange, reply },
          speaker: "媽媽",
          line: exchange && request ? "我剛剛想的跟事實不一樣。你是想讓我先問傷勢。我擔心你，也是可以先問你的。"
            : reply ? "我聽到了。你剛才問我擔心什麼，等我把手邊的事收完，可以再回你一句嗎？"
              : exchange ? "原來是這樣。那時我只顧著緊張，也想聽聽你怎麼想。"
                : "我不知道那句話讓你這麼委屈。今天我有聽到。",
          change: (request ? "你說了「" + request + "」" : "媽媽聽到你受傷後想先被關心的感受。")
            + (reply ? " 21:00 她會回應你的問題。" : exchange ? " 你們也互相說出了當時在想什麼。" : ""),
        };
      },
    },
    deliver: {
      title: "把紙條交給媽媽", purpose: "讓她讀到剛才寫下的感受。",
      scene: "entry", times: [2, 3], window: "20:30 與休息前可交付。",
      show: ({ turn, inventory }) => turn >= 2 && inventory.has(paper),
      lock: ({ inventory }) => inventory.has(paper) ? null : "需要先寫好一張紙條。",
      effect: (ctx) => {
        const reply = ctx.turn === 2;
        return {
          changes: { conveyed: true, specific: ctx.facts.specific || Boolean(ctx.facts.note.request), reply }, remove: [paper],
          speaker: "媽媽",
          line: reply ? "我看完了。你當時想先被問一聲還好嗎。晚一點，我可以問你一件事嗎？"
            : "我看完了，知道你當時覺得委屈。今晚先休息，我們改天再慢慢說。",
          change: reply ? "媽媽讀到感受，也留了一個休息前可以回應她的機會。"
            : "感受已傳達。休息前只夠讓她讀完，沒有再談一回合。",
          missed: reply ? null : "紙條在 21:00 才送到，錯過讀完之後再聊一回合的機會。",
        };
      },
    },
    follow: {
      title: "接住媽媽的回應", purpose: "聽她那時候在擔心什麼，也把剩下的一句話說完。",
      scene: "living", times: [3], window: "媽媽在 20:30 主動留了回應才可做。",
      show: ({ turn, facts }) => turn === 3 && facts.reply,
      lock: ({ facts }) => facts.reply ? null : "媽媽還沒有邀你繼續談。",
      aids: feelings,
      effect: (ctx, aid) => {
        const request = heardNeeds(ctx, aid);
        return {
          changes: { exchange: true, specific: ctx.facts.specific || Boolean(request), reply: false }, speaker: "媽媽",
          line: "我一看到傷口就急了。你先說你還好不好，我再告訴你我在怕什麼。",
          change: request ? "你們聽見彼此的擔心。你也說了「" + request + "」" : "你們互相說了一句當時沒有說出口的話。",
        };
      },
    },
  },

  objective: {
    title: "讓媽媽知道，你受傷後想先被關心",
    open: "媽媽還沒有聽見你受傷後想先被關心的感受。",
    met: ({ facts }) => facts.conveyed,
    progress: ({ history }) => history.length > 0,
  },
  extras: [
    { id: "clarified", title: "釐清一項實際誤會", open: "報備或就醫的誤會還可以再澄清。", met: ({ facts }) => cleared(facts) },
    { id: "exchange", title: "完成一次雙向交流", open: "今晚還沒有聽對方說出她的擔心。", met: ({ facts }) => facts.exchange },
    { id: "request", title: "說明希望得到的關心", open: "還可以說明下次希望她先怎麼關心你。", met: ({ facts }) => facts.specific },
  ],
  combos: [
    {
      id: "COMBO_MAKE_TIME", title: "為彼此留下時間",
      met: ({ history, facts }) => history[0]?.id === "reserve" && history[1]?.id === "clarify"
        && cleared(facts) && history[2]?.id === "express" && facts.specific && facts.exchange,
      explain: ({ history }) => "出門前的約定保留了九點的空檔。八點半先用"
        + (history[1].aid === "receipt" ? "收據" : "手機紀錄")
        + "解開誤會，所以最後的十分鐘能把需求說清楚，也能聽見對方的擔心。",
    },
  ],
  describe: ({ turn, period, facts }) => {
    if (!period) return "今晚的三次行動結束了。";
    if (turn === 3 && facts.booked) return "媽媽收完東西，在客廳留了約好的十分鐘。";
    if (turn === 3 && facts.reply) return "媽媽準備休息，記得還有一句話想對你說。";
    return period.situation;
  },
  review: "回到書桌前，看看今天哪些話終於被聽到了。",
  status: ({ facts, inventory, turn }) => [
    facts.booked && turn <= 3 ? "已約 21:00 談十分鐘" : null,
    inventory.has(paper) ? "紙條寫好了，媽媽還沒看到" : null,
    facts.rehearsal ? "想好了想怎麼被關心" : null,
    cleared(facts) ? "一項誤會已釐清" : null,
    facts.conveyed ? "媽媽已聽到感受" : null,
    facts.reply && turn === 3 ? "媽媽想在休息前再談一句" : null,
    facts.exchange ? "彼此的話都被聽見了" : null,
  ].filter(Boolean),
  reflect: ({ facts, inventory }, combo) => {
    if (combo) return "原來把事情講清楚，和留時間聽彼此，需要分開做。我記得自己那天怎麼開口。";
    if (facts.exchange) return "我以為只能先選一句話說。後來，她也說了當時沒說出口的擔心。";
    if (facts.conveyed) return "至少她知道我希望先被關心。還沒講完的，可以等下一次。";
    if (inventory.has(paper)) return "紙條還在。我把句子寫下來了，下次可以從這裡開始。";
    if (facts.rehearsal || facts.booked || facts.fact) return "我有做一點準備。真正想讓她聽見的話，還可以找下一次機會說。";
    return "今天我還沒準備好開口。這件事沒有因此失去意義。";
  },
};
