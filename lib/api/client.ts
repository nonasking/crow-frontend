/**
 * /api 프록시 호출 공통부.
 * 오류 응답은 본문을 문자열로 감싸지 않고 ApiError에 그대로 담아 던진다.
 */

/** 백엔드(또는 프록시)가 2xx가 아닌 응답을 줬을 때. body에는 오류 본문(DRF 검증 오류 등)이 들어 있다. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly body: unknown
  ) {
    super(`HTTP ${status}`);
    this.name = "ApiError";
  }
}

type ApiFetchInit = {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  /** 있으면 JSON으로 직렬화해 보낸다 */
  body?: unknown;
};

/** JSON API 호출. 2xx가 아니면 ApiError를 던지고, 204는 undefined를 돌려준다. */
export async function apiFetch<T>(url: string, { method = "GET", body }: ApiFetchInit = {}): Promise<T> {
  const res = await fetch(url, {
    method,
    ...(body !== undefined && {
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  });

  if (!res.ok) {
    throw new ApiError(res.status, await res.json().catch(() => null));
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

export const DEFAULT_ERROR_MESSAGE = "오류가 발생했습니다.";

/**
 * 화면에 보여 줄 오류 문구.
 * DRF 오류 본문({필드: [메시지]}, {detail: 메시지})에서 문자열만 모아 " / "로 잇는다.
 * 본문이 없거나(네트워크 오류 등) 문자열이 없으면 fallback을 쓴다.
 */
export function formatApiError(error: unknown, fallback = DEFAULT_ERROR_MESSAGE): string {
  if (error instanceof ApiError && error.body && typeof error.body === "object") {
    const messages = Object.values(error.body)
      .flat()
      .filter((m): m is string => typeof m === "string");
    if (messages.length) return messages.join(" / ");
  }
  return fallback;
}
