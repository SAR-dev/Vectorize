import type { inferRouterOutputs } from "@trpc/server";
import type { AppRouter } from "@/server/routers/_app";

type RouterOutput = inferRouterOutputs<AppRouter>;

export type IssueRow = RouterOutput["issues"]["list"]["items"][number];
export type IssueDetail = RouterOutput["issues"]["get"];
export type IssueEvent = RouterOutput["issues"]["events"][number];
export type TimelineRow = RouterOutput["issues"]["timeline"][number];
export type ProjectStatus = RouterOutput["projects"]["statuses"]["statuses"][number];
export type ProjectMember = RouterOutput["projects"]["members"][number];
export type ProjectLabel = RouterOutput["projects"]["labels"][number];
export type ProjectSprint = RouterOutput["projects"]["sprints"][number];
export type ProjectIssueTypeRow = RouterOutput["projects"]["issueTypes"][number];
export type ProjectFieldRow = RouterOutput["projects"]["fields"][number];

export type ProjectHeader = {
  id: string;
  key: string;
  name: string;
  description: string | null;
  boardSwimlane: "none" | "assignee" | "priority" | "epic";
};
