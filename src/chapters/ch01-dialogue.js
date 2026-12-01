const reply = (id, line, feedback, { all, any, missing, goals = [], pause } = {}) =>
  ({ id, line, feedback, all, any, missing, goals, pause });

export const dialogue = {
  speaker: "媽媽",
  goals: {
    G_SCHEDULE: "活動時間已釐清",
    G_NOTICE: "報備事實已釐清",
    G_TREATMENT: "就醫情形已釐清",
    G_FEELING: "個人感受或需求已表達",
    G_NEXT_STEP: "下一步安排已提出",
  },
  rounds: [
    {
      id: "R1_SCHEDULE", title: "行程與報備",
      opening: "你不是早就放學了嗎？怎麼這麼晚才回來？我還以為你根本沒有告訴我。",
      press: { line: "你以為我今天沒有社團活動嗎？", feedback: "我以為你四點多就放學了，也不記得有收到什麼訊息。", reward: "C_MOTHER_SCHEDULE" },
      present: {
        I_PHONE_NOTICE: { goals: ["G_NOTICE"], feedback: "我看到了，16:10 你有先告訴我。" },
        I_CLUB_SCHEDULE: { goals: ["G_SCHEDULE"], feedback: "原來通知單上寫著活動到五點。" },
        D_PHONE_ACK: { goals: ["G_NOTICE"], feedback: "我那時候還有回你「路上小心」。我想起來了。" },
      },
      unrelated: "我知道這件事了。我現在想弄清楚的是你今天的行程和報備情形。",
      responses: [
        reply("R1_B", "我今天有社團活動，只是比較晚結束。", ({ goals }) => goals.has("G_SCHEDULE") ? "嗯，通知單上的時間我看到了。" : "原來今天有社團活動。活動到幾點呢？"),
        reply("R1_E", "社團活動到五點才結束，我下午也有先傳訊息。", "原來社團到五點才結束，你也有先跟我說。", { all: ["I_PHONE_NOTICE", "I_CLUB_SCHEDULE"], goals: ["G_SCHEDULE", "G_NOTICE"] }),
        reply("R1_C", "我下午就有傳訊息告訴你。", "好，我知道你有先傳訊息了。", { all: ["I_PHONE_NOTICE"], goals: ["G_NOTICE"] }),
        reply("R1_A", "我又不是故意晚回來的。", ({ goals }) => goals.size ? "嗯，我聽見了。" : "我還是不太清楚你今天的行程。"),
        reply("R1_F", "你當時還有回覆我「路上小心」。", "原來我當時還有回覆你，是我沒想起來。", { all: ["D_PHONE_ACK"], goals: ["G_NOTICE"] }),
        reply("R1_D", "今天的社團活動安排到五點。", "原來今天的活動安排到五點。", { all: ["I_CLUB_SCHEDULE"], goals: ["G_SCHEDULE"] }),
      ],
      after: ({ goals }) => {
        if (goals.has("G_SCHEDULE") && goals.has("G_NOTICE")) return "現在我比較清楚你今天的行程了。";
        if (goals.has("G_SCHEDULE") || goals.has("G_NOTICE")) return "至少這部分我知道了，其他事情我們再慢慢說。";
        return "今天的行程好像還沒有完全說清楚。";
      },
    },
    {
      id: "R2_TREATMENT", title: "傷勢與就醫",
      opening: "那你摔倒之後呢？你有沒有先好好處理傷口？",
      press: { line: "你是擔心我受傷後沒有去看醫生嗎？", feedback: "對啊，我看到你的膝蓋受傷，就怕你沒有先處理。", reward: "C_MOTHER_INJURY" },
      present: {
        I_CLINIC_TREATMENT: { goals: ["G_TREATMENT"], feedback: "收據寫著 17:40，你已經在診所處理過傷口了。" },
        D_CLINIC_CARE: { goals: ["G_TREATMENT"], feedback: "我看到完整的處置了。你有先清潔和包紮。" },
        I_PHONE_INJURY: { feedback: "我知道你當時說要去診所，但我還不知道後來的情形。" },
        I_CLUB_SCHEDULE: { feedback: "這張通知能交代活動時間。我現在想知道的是你的傷口。" },
      },
      unrelated: "這讓我知道了另一件事。我想弄清楚你後來有沒有處理傷口。",
      responses: [
        reply("R2_C", "我有去診所，這裡還有收據。", "原來你已經先去診所了。", { all: ["I_CLINIC_TREATMENT"], goals: ["G_TREATMENT"] }),
        reply("R2_A", "反正我現在已經沒事了。", ({ goals }) => goals.has("G_TREATMENT") ? "知道你已經先處理過，我放心一些了。" : "我還是想知道你有沒有先處理傷口。"),
        reply("R2_D", "我今天社團活動到五點才結束。", ({ goals }) => goals.has("G_TREATMENT") ? "社團時間我知道了。剛才也看到你的就醫紀錄了。" : "我知道社團時間了，但我現在問的是你的傷口。", { all: ["I_CLUB_SCHEDULE"] }),
        reply("R2_F", "我有先傳訊息，後來也確實去了診所。", "原來你有先告訴我，也確實去處理了。", { all: ["I_PHONE_INJURY", "I_CLINIC_TREATMENT"], goals: ["G_TREATMENT"] }),
        reply("R2_B", "我當時有打算去診所。", ({ goals }) => goals.has("G_TREATMENT") ? "我看到當時的訊息，也看到你後來真的去了。" : "我知道你有打算去診所，但後來有去嗎？", { all: ["I_PHONE_INJURY"] }),
        reply("R2_E", "診所幫我清潔和包紮，也有給我照顧提醒。", "知道你有先處理傷口，我就比較清楚了。", { all: ["D_CLINIC_CARE"], goals: ["G_TREATMENT"] }),
      ],
    },
    {
      id: "R3_FEELING", title: "考量與感受",
      opening: "我也是因為擔心你，你怎麼還一直跟我生氣？",
      press: { line: "你剛才看到我受傷的時候，最擔心的是什麼？", feedback: "我看到你受傷，第一個想到的就是萬一下次更嚴重怎麼辦。", reward: "C_MOTHER_CONCERN" },
      responses: [
        reply("R3_B", "你剛才那樣說，我其實很難過。", "原來剛才那些話讓你很難過。", { goals: ["G_FEELING"] }),
        reply("R3_G", "我有先報備，而且社團真的到五點。", "你剛說的是行程。我想知道你現在的感受。", { all: ["I_PHONE_NOTICE", "I_CLUB_SCHEDULE"] }),
        reply("R3_D", "我知道你是擔心我，但剛才被責備，我還是很難過。", "我剛才只想到你的安全，沒有先想到你的感受。", { any: ["C_MOTHER_CONCERN", "I_FRIEND_PERSPECTIVE"], goals: ["G_FEELING"] }),
        reply("R3_A", "反正你每次都這樣。", "我好像還沒有真的弄清楚你現在的想法。"),
        reply("R3_E", "我受傷的時候，其實希望你能先問我還好不好。", "我知道了，你希望我先問問你還痛不痛。", { all: ["I_DIARY_FEELING"], goals: ["G_FEELING"] }),
        reply("R3_C", "我現在還不想繼續談，希望先冷靜一下。", "好，那我們可以先不要繼續談。", { goals: ["G_FEELING"], pause: true }),
        reply("R3_F", "我希望你先關心我的傷勢。等我休息好，再一起討論安全。", "我聽到了。你希望我先問你的傷勢。", { all: ["D_DIARY_NEED"], goals: ["G_FEELING"] }),
        reply("R3_H", "我希望受傷的時候，可以像以前一樣先被關心。", "我知道了，你想先聽到一句關心。", { all: ["I_PHOTO_NOTE"], goals: ["G_FEELING"] }),
      ],
    },
    {
      id: "R4_NEXT_STEP", title: "接下來的安排",
      opening: ({ paused }) => paused ? "好，我們先歇一歇。你接下來想怎麼安排？" : "那你現在希望怎麼做？",
      press: { line: "如果晚一點再談，你什麼時候有空？", feedback: "八點半之後可以，我到時候會在家。", reward: "C_MOTHER_AVAILABLE" },
      responses: [
        reply("R4_B", "我想先休息一下，等準備好再談。", "好，你可以先休息一下。", { goals: ["G_NEXT_STEP"] }),
        reply("R4_F", "我們八點半再好好談，可以嗎？", "好，那我們晚一點再談。", { all: ["C_MOTHER_AVAILABLE"], goals: ["G_NEXT_STEP"] }),
        reply("R4_REPAIR_NOTICE", "我下午有傳訊息，你當時也有回覆。我想晚點再一起談談。", "原來我當時有收到。好，我們晚點再談。", { all: ["D_PHONE_ACK"], missing: "G_NOTICE", goals: ["G_NOTICE", "G_NEXT_STEP"] }),
        reply("R4_A", "我不知道，反正就這樣吧。", "好，那我們先保留一點時間。"),
        reply("R4_C", "我想先戴耳機休息，稍後再談。", "好，你可以先休息一下。", { all: ["ITEM_HEADPHONES"], goals: ["G_NEXT_STEP"] }),
        reply("R4_E", "我想先和朋友聊十分鐘，晚點再決定怎麼談。", "好，你可以先找朋友聊聊。", { all: ["D_FRIEND_TIME"], goals: ["G_NEXT_STEP"] }),
        reply("R4_REPAIR_FEELING", "我希望你先關心我的傷勢。我想休息一下，晚點再談。", "我知道了。你希望我先問你的傷勢，那我們就等你休息好了再談。", { all: ["D_DIARY_NEED"], missing: "G_FEELING", goals: ["G_FEELING", "G_NEXT_STEP"] }),
        reply("R4_D", "我想先照顧好傷口，等一下再談。", "那你先照顧好自己的傷口。", { any: ["I_CARE_AVAILABLE", "I_CLINIC_TREATMENT"], goals: ["G_NEXT_STEP"] }),
        reply("R4_G", "我想先傳訊息問朋友有沒有空陪我聊聊。", "好，你可以先找朋友聊聊。", { all: ["I_FRIEND_SUPPORT", "ITEM_PHONE"], goals: ["G_NEXT_STEP"] }),
        reply("R4_REPAIR_TREATMENT", "診所已經處理過傷口，我想先照顧好自己再談。", "原來你有先讓診所處理。等你休息好再談。", { all: ["D_CLINIC_CARE"], missing: "G_TREATMENT", goals: ["G_TREATMENT", "G_NEXT_STEP"] }),
      ],
    },
  ],
};
