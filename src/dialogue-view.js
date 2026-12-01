import { button, el } from "./ui.js";

export function createDialogueView(root, game, modal, { portrait, inventory, changed, onEnding }) {
  const { chapter } = game;
  const close = () => modal.close();

  function act(kind, id, round) {
    if (!game.speak(kind, id, round)) return false;
    close();
    changed();
    root.querySelector(".dialogue-question")?.focus({ preventScroll: true });
    return true;
  }

  function chooseEvidence(view) {
    const entries = [...game.state.owned].filter((id) =>
      ["information", "deep"].includes(chapter.records[id].category) && !chapter.records[id].privateRecord);
    const choice = el("div", "evidence-grid");
    const details = el("div", "evidence-details muted", entries.length ? "選取一項資訊可先閱讀原文。" : "目前手邊沒有可出示的證據。");
    let selected;
    const confirm = button("確認出示", () => {
      if (selected) act("present", selected, view.id);
    }, { primary: true, disabled: true });
    confirm.dataset.confirmEvidence = "true";
    for (const id of entries) {
      const record = chapter.records[id];
      const row = el("label", "evidence-option");
      const radio = el("input");
      radio.type = "radio";
      radio.name = "evidence-choice";
      radio.value = id;
      radio.dataset.evidence = id;
      const copy = el("span");
      copy.append(el("strong", "", record.title), el("small", "", record.summary));
      row.append(radio, copy);
      choice.append(row);
      radio.addEventListener("change", () => {
        if (!radio.checked) return;
        selected = id;
        confirm.disabled = false;
        details.replaceChildren(...record.lines.map((line) => el("p", "", line)));
      });
    }
    modal.show({
      title: "選擇要出示的證據", kicker: "本輪可正式出示一次", accent: "blue",
      content: [choice, details], onDismiss: close,
      actions: [button("取消", close), confirm],
    });
  }

  function chooseInvestigation() {
    const targets = game.investigationTargets();
    if (!targets.length) return;
    const rows = el("div", "investigation-options");
    for (const target of targets) {
      const item = button("", () => {
        if (!game.startInvestigation(target.id)) return;
        close();
        changed();
        window.scrollTo(0, 0);
      }, { className: "investigation-option" });
      item.dataset.target = target.id;
      item.append(el("strong", "", target.title), el("small", "", target.deep ? "需要一次深入調查機會" : target.hint));
      rows.append(item);
    }
    modal.show({ title: "想補查哪件事？", kicker: "補充調查", accent: "blue",
      content: [el("p", "", "選擇一項目標，完成才會使用一次機會。"), rows], onDismiss: close,
      actions: [button("繼續對話", close)] });
  }

  function finishEarly() {
    modal.show({ title: "先結束這次談話？", accent: "blue", onDismiss: close,
      content: [el("p", "", "目前已完成的情境成果會保留下來。")],
      actions: [button("繼續談", close), button("結束對話", () => {
        if (game.finishDialogue()) onEnding();
      }, { primary: true })] });
  }

  function render() {
    const view = game.conversation;
    root.dataset.round = view.id;
    const header = el("header", "dialogue-header");
    const heading = el("div");
    const topic = el("h1", "", view.title);
    topic.id = "dialogue-title";
    heading.append(el("p", "chapter-label", "客廳 · " + chapter.time), topic);
    const counts = el("div", "dialogue-counts");
    const roundCount = el("strong", "", "對話 " + view.number + " / " + view.total);
    roundCount.dataset.dialogueNumber = view.number;
    const investigationCount = el("p", "", "補充調查 " + game.state.investigationRemaining + " 次");
    investigationCount.dataset.investigationLeft = game.state.investigationRemaining;
    counts.append(roundCount, investigationCount);
    header.append(heading, counts);
    const grid = el("div", "dialogue-layout");
    const image = el("figure", "dialogue-portrait");
    image.innerHTML = portrait();
    grid.append(image);

    const main = el("section", "dialogue-conversation");
    const question = el("div", "dialogue-question");
    question.tabIndex = -1;
    question.append(el("div", "dialogue-speaker", view.speaker), el("p", "dialogue-line", "「" + view.opening + "」"));
    main.append(question);

    if (view.notes.length || view.committed) {
      const journal = el("div", "dialogue-notes");
      journal.setAttribute("aria-live", "polite");
      for (const note of view.notes) {
        const shown = note.evidence ? "你出示了「" + chapter.records[note.evidence].title + "」。" : "你：「" + note.line + "」";
        journal.append(el("p", "muted", shown), el("p", "", view.speaker + "：「" + note.feedback + "」"));
      }
      if (view.committed) {
        journal.append(el("p", "muted", "你：「" + view.committed.line + "」"),
          el("p", "dialogue-reaction", view.speaker + "：「" + [view.committed.feedback, view.committed.wrap].filter(Boolean).join(" ") + "」"));
      }
      main.append(journal);
    }
    if (view.committed) {
      const next = button(view.last ? "回到書桌前" : "繼續對話", () => {
        if (!game.advance(view.id)) return;
        if (!game.isTalking) onEnding();
        else {
          changed();
          root.querySelector(".dialogue-question")?.focus({ preventScroll: true });
        }
      }, { primary: true });
      next.dataset.advance = view.id;
      main.append(next);
    } else {
      const tools = el("div", "dialogue-tools");
      const press = button(view.usedPress ? "已追問" : "追問", () => act("press", null, view.id),
        { disabled: !view.canPress, className: "compact" });
      press.dataset.press = "true";
      tools.append(press);
      if (view.supportsPresent) {
        const present = button(view.usedPresent ? "已出示證據" : "出示證據", () => chooseEvidence(view),
          { disabled: !view.canPresent, className: "compact" });
        present.dataset.present = "true";
        tools.append(present);
      }
      tools.append(button("查看資訊", inventory, { className: "compact plain" }));
      const investigate = button("補充調查", chooseInvestigation, { className: "compact",
        disabled: game.investigationTargets().length === 0 });
      investigate.dataset.investigate = "true";
      tools.append(investigate);
      main.append(tools);
      const responses = el("div", "dialogue-responses");
      responses.setAttribute("aria-label", "可以怎麼回應");
      for (const response of view.responses) {
        const reply = button("「" + response.line + "」", () => act("respond", response.id, view.id),
          { className: "dialogue-response" });
        reply.dataset.response = response.id;
        responses.append(reply);
      }
      main.append(responses);
    }
    main.append(button("先結束這次談話", finishEarly, { className: "compact dialogue-end plain" }));
    grid.append(main);
    root.replaceChildren(header, grid);
  }
  return { render };
}
