"use client";

import { Badge } from "@app/ui";
import { useTranslations } from "next-intl";
import { type KeyboardEvent, useRef, useState } from "react";

const tabs = [
  {
    id: "list",
    label: "tabList",
    title: "tabListTitle",
    copy: "tabListCopy",
  },
  {
    id: "board",
    label: "tabBoard",
    title: "tabBoardTitle",
    copy: "tabBoardCopy",
  },
  {
    id: "backlog",
    label: "tabBacklog",
    title: "tabBacklogTitle",
    copy: "tabBacklogCopy",
  },
  {
    id: "timeline",
    label: "tabTimeline",
    title: "tabTimelineTitle",
    copy: "tabTimelineCopy",
  },
] as const;

type TabId = (typeof tabs)[number]["id"];

function statusVariant(status: string): "todo" | "in-progress" | "done" {
  if (status === "done") {
    return "done";
  }

  if (status === "in_progress") {
    return "in-progress";
  }

  return "todo";
}

const issues = [
  {
    key: "DEMO-128",
    title: "previewIssueOne",
    status: "in_progress",
    statusLabel: "previewStatus",
    bar: "landing-demo-bar--one",
  },
  {
    key: "DEMO-127",
    title: "previewIssueTwo",
    status: "todo",
    statusLabel: "previewTodo",
    bar: "landing-demo-bar--two",
  },
  {
    key: "DEMO-131",
    title: "demoIssueThree",
    status: "todo",
    statusLabel: "previewTodo",
    bar: "landing-demo-bar--three",
  },
  {
    key: "DEMO-124",
    title: "demoIssueFour",
    status: "done",
    statusLabel: "demoDone",
    bar: "landing-demo-bar--four",
  },
] as const;

export function LandingProductDemo() {
  const t = useTranslations("landing");
  const [active, setActive] = useState<TabId>("list");
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  function selectTab(index: number) {
    const next = tabs[index];
    if (next) {
      setActive(next.id);
      tabRefs.current[index]?.focus();
    }
  }

  function onTabKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      event.preventDefault();
      selectTab((index + 1) % tabs.length);
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      event.preventDefault();
      selectTab((index - 1 + tabs.length) % tabs.length);
    } else if (event.key === "Home") {
      event.preventDefault();
      selectTab(0);
    } else if (event.key === "End") {
      event.preventDefault();
      selectTab(tabs.length - 1);
    }
  }

  const current = tabs.find((tab) => tab.id === active) ?? tabs[0];

  return (
    <div className="landing-demo">
      <div aria-label={t("productTitle")} className="landing-demo-tabs" role="tablist">
        {tabs.map((tab, index) => (
          <button
            aria-controls="landing-panel"
            aria-selected={active === tab.id}
            className="landing-demo-tab"
            id={`landing-tab-${tab.id}`}
            key={tab.id}
            onClick={() => setActive(tab.id)}
            onKeyDown={(event) => onTabKeyDown(event, index)}
            ref={(element) => {
              tabRefs.current[index] = element;
            }}
            role="tab"
            tabIndex={active === tab.id ? 0 : -1}
            type="button"
          >
            {t(tab.label)}
          </button>
        ))}
      </div>

      <div
        aria-labelledby={`landing-tab-${active}`}
        className="landing-demo-panel"
        id="landing-panel"
        role="tabpanel"
      >
        <div className="landing-demo-copy">
          <h3>{t(current.title)}</h3>
          <p>{t(current.copy)}</p>
        </div>

        <div className="landing-demo-visual">
          {active === "list" ? (
            <div className="landing-demo-rows">
              {issues.map((issue) => (
                <div className="landing-demo-row" key={issue.key}>
                  <span className="landing-demo-key font-[family-name:var(--font-mono)]">
                    {issue.key}
                  </span>
                  <span>{t(issue.title)}</span>
                  <Badge variant={statusVariant(issue.status)}>{t(issue.statusLabel)}</Badge>
                </div>
              ))}
            </div>
          ) : null}

          {active === "board" ? (
            <div className="landing-demo-board">
              {(["todo", "in_progress", "done"] as const).map((column) => (
                <div className="landing-demo-column" key={column}>
                  <span className="landing-demo-column-title">
                    <span className={`dot dot--${column}`} />
                    {column === "todo"
                      ? t("previewTodo")
                      : column === "in_progress"
                        ? t("previewStatus")
                        : t("demoDone")}
                  </span>
                  {issues
                    .filter((issue) => issue.status === column)
                    .map((issue) => (
                      <div className="landing-demo-card" key={issue.key}>
                        <span className="landing-demo-key font-[family-name:var(--font-mono)]">
                          {issue.key}
                        </span>
                        <span>{t(issue.title)}</span>
                      </div>
                    ))}
                </div>
              ))}
            </div>
          ) : null}

          {active === "backlog" ? (
            <div className="landing-demo-backlog">
              <div className="landing-demo-group-head">
                <strong>{t("demoSprint")}</strong>
                <Badge variant="accent">{t("previewStatus")}</Badge>
              </div>
              <div className="landing-demo-rows">
                {issues.slice(1, 3).map((issue) => (
                  <div className="landing-demo-row" key={issue.key}>
                    <span className="landing-demo-key font-[family-name:var(--font-mono)]">
                      {issue.key}
                    </span>
                    <span>{t(issue.title)}</span>
                    <Badge>{t("previewTodo")}</Badge>
                  </div>
                ))}
              </div>
              <div className="landing-demo-group-head">
                <strong>{t("demoBacklog")}</strong>
                <Badge>{t("demoIssueFour")}</Badge>
              </div>
              <div className="landing-demo-rows">
                {issues.slice(3).map((issue) => (
                  <div className="landing-demo-row" key={issue.key}>
                    <span className="landing-demo-key font-[family-name:var(--font-mono)]">
                      {issue.key}
                    </span>
                    <span>{t(issue.title)}</span>
                    <Badge>{t("previewTodo")}</Badge>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {active === "timeline" ? (
            <div className="landing-demo-timeline">
              {issues.map((issue) => (
                <div className="landing-demo-timeline-row" key={issue.key}>
                  <span className="landing-demo-key font-[family-name:var(--font-mono)]">
                    {issue.key}
                  </span>
                  <span className="landing-demo-track">
                    <span className={`landing-demo-bar ${issue.bar}`} />
                  </span>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
