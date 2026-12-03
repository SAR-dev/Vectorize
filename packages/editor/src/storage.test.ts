import { describe, expect, it } from "vitest";
import { extractReferences, toPlainText } from "./convert";
import { storageToDoc } from "./storage";
import { validateDoc } from "./validate";

const storage = `
<h2>システム設計書の更新</h2>
<p>設計方針を <strong>承認</strong> し、<ac:link><ri:page ri:content-title="API 設計メモ" /></ac:link>
と <ac:link><ri:issue ri:key="PROJ-123" /></ac:link> を参照します。</p>
<ac:structured-macro ac:name="info">
  <ac:rich-text-body><p>関係者に共有する。</p></ac:rich-text-body>
</ac:structured-macro>
<ac:structured-macro ac:name="code">
  <ac:parameter ac:name="language">typescript</ac:parameter>
  <ac:plain-text-body>const 設計 = true;</ac:plain-text-body>
</ac:structured-macro>
<ac:task-list>
  <ac:task><ac:task-status>complete</ac:task-status><ac:task-body>レビュー</ac:task-body></ac:task>
  <ac:task><ac:task-status>incomplete</ac:task-status><ac:task-body>実装</ac:task-body></ac:task>
</ac:task-list>
<table>
  <tr><th>項目</th><th>値</th></tr>
  <tr><td>設計</td><td>承認済み</td></tr>
</table>
<ac:image><ri:attachment ri:filename="設計図.png" /></ac:image>
<ac:structured-macro ac:name="toc" />
<script>alert("boom")</script>
`;

describe("storageToDoc", () => {
  it("maps common storage XHTML into a valid Japanese document", () => {
    const doc = storageToDoc(storage);
    validateDoc(doc);

    const serialized = JSON.stringify(doc);
    expect(serialized).toContain('"type":"callout"');
    expect(serialized).toContain('"type":"taskList"');
    expect(serialized).toContain('"type":"table"');
    expect(serialized).toContain('"type":"attachment"');
    expect(serialized).toContain('"name":"toc"');
    expect(serialized).not.toContain("alert(");
    expect(toPlainText(doc)).toContain("システム設計書の更新");
    expect(toPlainText(doc)).toContain("設計方針");
    expect(serialized).toContain('"type":"pageLink"');
    expect(serialized).toContain('"title":"API 設計メモ"');
    expect(serialized).toContain('"type":"issueReference"');
    expect(serialized).toContain('"key":"PROJ-123"');
    expect(extractReferences(doc)).toEqual([]);
  });

  it("drops unsafe attributes and keeps an allow-listed link", () => {
    const doc = storageToDoc(
      '<p><a href="https://example.com" onclick="alert(1)" style="color:red">リンク</a></p>',
    );
    validateDoc(doc);
    const serialized = JSON.stringify(doc);
    expect(serialized).toContain("https://example.com");
    expect(serialized).not.toContain("onclick");
    expect(serialized).not.toContain("color:red");
  });
});
