import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError, DEFAULT_ERROR_MESSAGE, apiFetch, formatApiError } from "@/lib/api/client";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("apiFetch", () => {
  it("GET은 본문 없이 보내고 JSON을 돌려준다", async () => {
    const spy = vi.fn<typeof fetch>(async () => Response.json({ ok: 1 }));
    vi.stubGlobal("fetch", spy);

    await expect(apiFetch("/api/x/")).resolves.toEqual({ ok: 1 });
    expect(spy).toHaveBeenCalledWith("/api/x/", { method: "GET" });
  });

  it("body가 있으면 JSON으로 직렬화하고 Content-Type을 붙인다", async () => {
    const spy = vi.fn<typeof fetch>(async () => Response.json({ id: 3 }, { status: 201 }));
    vi.stubGlobal("fetch", spy);

    await apiFetch("/api/x/", { method: "POST", body: { amount: 1 } });

    expect(spy).toHaveBeenCalledWith("/api/x/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ amount: 1 }),
    });
  });

  it("204는 본문을 읽지 않고 undefined를 돌려준다", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 204 })));
    await expect(apiFetch("/api/x/1/", { method: "DELETE" })).resolves.toBeUndefined();
  });

  it("오류 응답은 상태와 본문을 담은 ApiError로 던진다", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json({ amount: ["필수 항목입니다."] }, { status: 400 }))
    );

    const error: unknown = await apiFetch("/api/x/").catch((e) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      status: 400,
      body: { amount: ["필수 항목입니다."] },
      message: "HTTP 400",
    });
  });

  it("오류 본문이 JSON이 아니면 body는 null이다", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("<html>", { status: 502 })));
    const error = await apiFetch("/api/x/").catch((e) => e);
    expect(error).toMatchObject({ status: 502, body: null });
  });
});

describe("formatApiError", () => {
  it("필드별 검증 오류 메시지를 모아 잇는다", () => {
    const error = new ApiError(400, { amount: ["필수 항목입니다."], non_field_errors: ["이미 존재합니다."] });
    expect(formatApiError(error)).toBe("필수 항목입니다. / 이미 존재합니다.");
  });

  it("detail 문자열도 그대로 보여준다", () => {
    expect(formatApiError(new ApiError(401, { detail: "인증 필요" }))).toBe("인증 필요");
  });

  it("본문이 없거나 네트워크 오류면 기본 문구를 쓴다", () => {
    expect(formatApiError(new ApiError(502, null))).toBe(DEFAULT_ERROR_MESSAGE);
    expect(formatApiError(new TypeError("Failed to fetch"))).toBe(DEFAULT_ERROR_MESSAGE);
    expect(formatApiError(new ApiError(500, { nested: { a: 1 } }))).toBe(DEFAULT_ERROR_MESSAGE);
  });
});
