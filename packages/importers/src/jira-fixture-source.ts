import { readFile } from "node:fs/promises";
import path from "node:path";
import type {
  JiraAttachment,
  JiraComment,
  JiraField,
  JiraIssue,
  JiraIssueType,
  JiraProject,
  JiraSource,
  JiraSprint,
  JiraStatus,
  JiraUser,
  JiraWorklog,
} from "./jira";

export type JiraFixture = {
  project: JiraProject;
  statuses: JiraStatus[];
  issueTypes: JiraIssueType[];
  issues: JiraIssue[];
  comments?: Record<string, JiraComment[]>;
  sprints?: JiraSprint[];
  fields?: JiraField[];
  worklogs?: Record<string, JiraWorklog[]>;
  watchers?: Record<string, JiraUser[]>;
  attachments?: Record<string, { base64: string; contentType: string }>;
};

export class FixtureJiraSource implements JiraSource {
  private readonly fixture: JiraFixture;

  constructor(fixture: JiraFixture) {
    this.fixture = fixture;
  }

  async project() {
    return this.fixture.project;
  }

  async statuses() {
    return this.fixture.statuses;
  }

  async issueTypes() {
    return this.fixture.issueTypes;
  }

  async *issues() {
    yield this.fixture.issues;
  }

  async *comments(issueKey: string) {
    yield this.fixture.comments?.[issueKey] ?? [];
  }

  async watchers(issueKey: string) {
    return this.fixture.watchers?.[issueKey] ?? [];
  }

  async *worklogs(issueKey: string) {
    yield this.fixture.worklogs?.[issueKey] ?? [];
  }

  async fields() {
    return this.fixture.fields ?? [];
  }

  async *sprints() {
    for (const sprint of this.fixture.sprints ?? []) {
      yield sprint;
    }
  }

  static async load(directory: string): Promise<FixtureJiraSource> {
    const fixture = JSON.parse(
      await readFile(path.join(directory, "jira.json"), "utf8"),
    ) as JiraFixture;
    return new FixtureJiraSource(fixture);
  }

  async downloadAttachment(attachment: JiraAttachment) {
    const content = this.fixture.attachments?.[attachment.id];
    if (!content) {
      throw new Error(`Fixture attachment ${attachment.id} has no content`);
    }
    return {
      bytes: new Uint8Array(Buffer.from(content.base64, "base64")),
      contentType: content.contentType,
    };
  }
}
