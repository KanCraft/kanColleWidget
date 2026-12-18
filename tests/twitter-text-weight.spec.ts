import { describe, it, expect } from "vitest";
import { calculateTwitterWeight } from "../scripts/twitter-text-weight";

// X 公式の twitter-text（config v3）と同じ数え方になることを確かめる
describe("calculateTwitterWeight", () => {
  it("ラテン文字と数字は 1 文字 1 と数える", () => {
    expect(calculateTwitterWeight("abc 123")).toBe(7);
  });

  it("ひらがな・カタカナ・漢字は 1 文字 2 と数える", () => {
    expect(calculateTwitterWeight("あア艦")).toBe(6);
  });

  it("全角の句読点と括弧は 2 と数える", () => {
    expect(calculateTwitterWeight("、。（）")).toBe(8);
  });

  it("三点リーダ（U+2026）は 2 と数える", () => {
    expect(calculateTwitterWeight("…")).toBe(2);
  });

  it("一般句読点のうち weight 1 の範囲は 1 と数える", () => {
    // U+2014（EM DASH）、U+201C（左ダブル引用符）、U+2032（プライム）
    expect(calculateTwitterWeight("—“′")).toBe(3);
  });

  it("絵文字は結合した列も含めて 1 つで 2 と数える", () => {
    expect(calculateTwitterWeight("\u{1F600}")).toBe(2);
    // 肌の色の修飾子つき
    expect(calculateTwitterWeight("\u{1F44D}\u{1F3FD}")).toBe(2);
    // ZWJ シーケンス（家族）
    expect(calculateTwitterWeight("\u{1F468}‍\u{1F469}‍\u{1F467}")).toBe(2);
  });

  it("URL は長さに関わらず 23 と数える", () => {
    const url = "https://chromewebstore.google.com/detail/egkgleinehaapbpijnlpbllfeejjpceb";
    expect(calculateTwitterWeight(url)).toBe(23);
    expect(calculateTwitterWeight(`詳細 ${url} です`)).toBe(4 + 1 + 23 + 1 + 4);
  });

  it("改行は 1 と数える", () => {
    expect(calculateTwitterWeight("a\nb")).toBe(3);
  });

  it("NFC 正規化してから数える", () => {
    // 「か」+ 濁点（結合文字）は NFC で「が」1 文字になる
    expect(calculateTwitterWeight("が")).toBe(2);
  });

  it("v4.9.1 のベータ告知で X に拒否された文を 281 と数える", () => {
    const text = [
      "艦これウィジェット v4.9.1 ベータ版を公開しました（2026-12-18）。",
      "フィードバックはGitHubのIssuesか直接リプライしてください。",
      "メンテナンス後にゲーム画面が窓の大きさに合わせて拡大・縮小されなくなっていた不具合を直しました。あわせて、内部で使っているライブラリ（React、文字認識の Tes…",
    ].join("\n");
    expect(calculateTwitterWeight(text)).toBe(281);
  });
});
