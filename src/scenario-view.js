import { button, el } from "./ui.js";

const sectionTitles = {
  aid: "可輔助目前行動",
  context: "線索與時段",
  task: "已備好的物件",
};

export function createScenarioView(root, game, modal, { drawScene, onFinish }) {
  const definition = game.chapter.situation;
  const close = () => modal.close();

  function openResource(resource) {
    const lines = resource.lines ?? game.chapter.objects[resource.object]?.lines ?? [];
    const copy = el("div", "record-copy");
    for (const line of lines) copy.append(el("p", "", line));
    modal.show({
      title: resource.title, kicker: "查看不耗回合", accent: "blue", onDismiss: openResources,
      content: [el("p", "scenario-resource-use", resource.use), copy],
      actions: [button("回到手上資料", openResources, { primary: true })],
    });
  }

  function openResources() {
    const view = game.situationView;
    if (!view) return;
    const sections = [];
    for (const [type, title] of Object.entries(sectionTitles)) {
      const items = view.resources.filter((item) => item.type === type);
      if (!items.length) continue;
      const group = el("section", "resource-group");
      group.append(el("h3", "", title));
      for (const item of items) {
        const row = button("", () => openResource(item), { className: "scenario-resource" });
        row.dataset.resource = item.id;
        row.append(el("strong", "", item.title), el("span", "", item.summary));
        group.append(row);
      }
      sections.push(group);
    }
    modal.show({
      title: "手上的資訊與資源", kicker: "查看不耗回合", accent: "blue", onDismiss: close,
      content: sections.length ? sections : [el("p", "", "手上還沒有額外線索，仍可以寫下想說的話。")],
      actions: [button("回到情境", close, { primary: true })],
    });
  }

  function preview(action) {
    let selected = null;
    const note = el("p", "scenario-confirm-error");
    note.setAttribute("role", "status");
    const body = [el("p", "", action.purpose), el("p", "muted", action.window)];
    if (action.aids.length) {
      const aids = el("fieldset", "scenario-aids");
      aids.append(el("legend", "", "可以帶一件物品幫忙"));
      for (const item of [{ id: null, title: "直接行動" }, ...action.aids]) {
        const row = el("label", "scenario-aid");
        const control = el("input");
        control.type = "radio";
        control.name = "scenario-aid";
        control.value = item.id ?? "";
        control.checked = item.id === null;
        control.addEventListener("change", () => { if (control.checked) selected = item.id; });
        const copy = el("span", "scenario-aid-copy");
        copy.append(el("strong", "", item.title));
        if (item.detail) copy.append(el("small", "", item.detail));
        row.append(control, copy);
        aids.append(row);
      }
      body.push(aids);
    }
    body.push(note);
    const confirm = button("確認行動 · " + action.cost + " 回合", () => {
      const result = game.takeAction(action.id, selected, action.round);
      if (!result.ok) {
        note.textContent = result.reason;
        return;
      }
      close();
      render();
      root.querySelector("#situation-now")?.focus({ preventScroll: true });
    }, { primary: true });
    confirm.dataset.confirmAction = action.id;
    modal.show({
      title: action.title, kicker: definition.scenes[action.scene].title + " · 檢視不耗回合",
      accent: "blue", layout: "scenario-confirm", content: body, onDismiss: close, actions: [confirm],
    });
  }

  function confirmFinish(remaining) {
    if (!remaining) return onFinish();
    modal.show({
      title: "先把今晚留在這裡？", kicker: "保留目前成果", accent: "blue", onDismiss: close,
      content: [el("p", "", "還有 " + remaining + " 次行動機會。現在結束會依照已做的事留下紀錄。")],
      actions: [button("繼續", close), button("結束今晚", onFinish, { primary: true })],
    });
  }

  function render() {
    const view = game.situationView;
    if (!view) return;
    root.dataset.turn = String(view.turn);
    root.dataset.remaining = String(view.remaining);

    const heading = el("header", "scenario-heading");
    const title = el("div", "scenario-heading-title");
    title.append(el("p", "chapter-label", game.chapter.id + " · 情境行動"),
      el("h1", "", definition.objective.title));
    title.lastElementChild.id = "scenario-title";
    const remaining = el("p", "scenario-remaining");
    remaining.append(el("span", "", "剩餘"), el("strong", "", String(view.remaining)), el("span", "", "次行動"));
    remaining.dataset.remainingActions = String(view.remaining);
    heading.append(title, remaining);

    const timeline = el("ol", "scenario-timeline");
    timeline.setAttribute("aria-label", "今晚的三個時間點");
    definition.timeline.forEach((period, index) => {
      const point = el("li", "scenario-period");
      point.dataset.state = index + 1 === view.turn ? "current" : index + 1 < view.turn ? "past" : "later";
      if (index + 1 === view.turn) point.setAttribute("aria-current", "step");
      point.append(el("p", "scenario-time", period.time), el("strong", "", period.label), el("small", "", period.hint));
      timeline.append(point);
    });

    const columns = el("div", "scenario-columns");
    const left = el("section", "scenario-story");
    const scene = el("figure", "scenario-scene");
    scene.dataset.scene = view.scene.id;
    const canvas = el("canvas");
    canvas.width = 768;
    canvas.height = 390;
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", view.scene.title + (view.scene.mother ? "，你和媽媽在場" : "，你在這裡"));
    const sceneLabel = el("figcaption", "scenario-scene-label");
    sceneLabel.append(el("strong", "", view.scene.title), el("span", "", view.latest ? "剛才的行動場景" : "此刻的場景"));
    scene.append(canvas, sceneLabel);
    drawScene(canvas, view.scene, view);
    left.append(scene);

    const current = el("div", "scenario-current");
    const pageTitle = el("h2", "", view.period ? "現在 · " + view.period.label : "今晚的三次行動結束了");
    pageTitle.id = "situation-now";
    pageTitle.tabIndex = -1;
    current.append(pageTitle);
    if (view.period) current.append(el("p", "", view.situation));
    if (view.latest) {
      const reaction = el("div", "scenario-reaction");
      reaction.dataset.lastAction = view.latest.id;
      reaction.append(el("strong", "", view.latest.speaker + " · " + view.latest.title),
        el("p", "scenario-quote", "「" + view.latest.line + "」"), el("p", "scenario-change", view.latest.change));
      current.append(reaction);
    }
    if (view.objectives.length) {
      const facts = el("ul", "scenario-facts");
      for (const fact of view.objectives) facts.append(el("li", "", fact));
      current.append(facts);
    }
    left.append(current);

    const right = el("section", "scenario-choices");
    right.append(el("h2", "", view.remaining ? "下一步" : "回顧今晚"));
    if (view.remaining) {
      const list = el("div", "scenario-actions");
      for (const action of view.actions) {
        const item = button("", () => preview(action), { disabled: Boolean(action.reason), className: "scenario-action" });
        item.dataset.action = action.id;
        const caption = el("span", "scenario-action-heading");
        caption.append(el("strong", "", action.title), el("small", "scenario-cost", action.cost + " 回合"));
        item.append(caption, el("span", "scenario-action-purpose", action.purpose),
          el("small", action.reason ? "scenario-lock" : "scenario-window",
            action.reason ?? action.window + (action.aids.length ? " 可選一件輔助物品。" : "")));
        list.append(item);
      }
      right.append(list);
    } else {
      right.append(el("p", "scenario-complete-copy", definition.review));
    }
    const tools = el("div", "scenario-links");
    tools.append(button("查看手上資料 " + view.resources.length, openResources, { className: "plain compact resource-button" }),
      button(view.remaining ? "先結束今晚" : "查看成果", () => confirmFinish(view.remaining),
        view.remaining ? { className: "plain compact" } : { primary: true }));
    right.append(tools);
    columns.append(left, right);
    root.replaceChildren(heading, timeline, columns);
  }

  return { openResources, render };
}
