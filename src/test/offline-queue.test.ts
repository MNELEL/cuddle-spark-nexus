import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  cancelQueued, enqueue, flushQueue, pendingAttendance, readQueue, submitWrite, type Executors,
} from "@/lib/offline-queue";

const store = new Map<string, string>();
let online = true;
vi.stubGlobal("localStorage", {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
});
vi.stubGlobal("navigator", { get onLine() { return online; } });

const day = { classId: "c1", date: "2027-01-03" };
const offlineError = () => new TypeError("Failed to fetch");
function executors(over: Partial<Executors> = {}): Executors {
  const ok = async () => ({ ok: true });
  return { attendance: ok, ratings: ok, bonus: ok, event: ok, grade: ok, ...over };
}
const mark = (studentId: string, status: "present" | "absent" | "late") => ({ ...day, rows: [{ studentId, status }] });
const bonus = (id: string) => ({ ...day, id, studentId: "s1", points: 1, note: "" });

describe("offline write queue", () => {
  beforeEach(() => { localStorage.setItem("offline-writes:v1", "[]"); online = true; });

  it("removes a write only after the server confirmed it", async () => {
    const seen: number[] = [];
    const result = await submitWrite("u", "attendance", mark("s1", "absent"), {
      executors: executors({ attendance: async () => { seen.push(readQueue().length); } }),
    });
    expect(seen).toEqual([1]);
    expect(result.queued).toBe(false);
    expect(readQueue()).toHaveLength(0);
  });

  it("keeps the write on the device when the network drops, then sends it once", async () => {
    const send = vi.fn().mockRejectedValueOnce(offlineError()).mockResolvedValue({ ok: true });
    const options = { executors: executors({ attendance: send }) };
    expect(await submitWrite("u", "attendance", mark("s1", "absent"), options)).toEqual({ queued: true });
    expect(pendingAttendance(readQueue(), "c1", day.date).get("s1")).toBe("absent");
    expect((await flushQueue("u", options)).sent).toBe(1);
    expect((await flushQueue("u", options)).sent).toBe(0);
    expect(send).toHaveBeenCalledTimes(2);
  });

  it("does not touch the server while the browser reports no connection", async () => {
    online = false;
    const send = vi.fn();
    expect((await submitWrite("u", "bonus", bonus("b1"), { executors: executors({ bonus: send }) })).queued).toBe(true);
    expect(send).not.toHaveBeenCalled();
  });

  it("merges repeated marks of the same day and the last mark wins", () => {
    enqueue("u", "attendance", mark("s1", "absent"));
    enqueue("u", "attendance", mark("s2", "late"));
    enqueue("u", "attendance", mark("s1", "present"));
    expect(readQueue()).toHaveLength(1);
    expect(Object.fromEntries(pendingAttendance(readQueue(), "c1", day.date))).toEqual({ s1: "present", s2: "late" });
  });

  it("re-sends a mark that changed while the previous one was on its way", async () => {
    const sent: string[] = [];
    enqueue("u", "attendance", mark("s1", "absent"));
    await flushQueue("u", {
      executors: executors({
        attendance: async (p) => {
          sent.push(p.rows[0]!.status);
          if (sent.length === 1) enqueue("u", "attendance", mark("s1", "late"));
        },
      }),
    });
    expect(sent).toEqual(["absent", "late"]);
    expect(readQueue()).toHaveLength(0);
  });

  it("reports a server rejection and does not hold back other kinds", async () => {
    enqueue("u", "attendance", mark("s1", "absent"));
    enqueue("u", "bonus", bonus("b1"));
    const options = { executors: executors({ attendance: async () => { throw new Error("הכיתה לא נמצאה"); } }) };
    const result = await flushQueue("u", options);
    expect(result.sent).toBe(1);
    expect(readQueue().map((e) => [e.kind, e.error])).toEqual([["attendance", "הכיתה לא נמצאה"]]);
  });

  it("a rejected tap throws, without dropping older marks merged into the same entry", async () => {
    const options = { executors: executors({ attendance: async () => { throw new Error("לא"); } }) };
    await expect(submitWrite("u", "attendance", mark("s1", "absent"), options)).rejects.toThrow("לא");
    expect(readQueue()).toHaveLength(0);
    enqueue("u", "attendance", mark("s1", "absent"));
    await expect(submitWrite("u", "attendance", mark("s2", "late"), options)).rejects.toThrow("לא");
    expect(pendingAttendance(readQueue(), "c1", day.date).size).toBe(2);
  });

  it("never sends another user's writes from a shared device", async () => {
    enqueue("other", "bonus", bonus("b1"));
    const send = vi.fn();
    await flushQueue("u", { executors: executors({ bonus: send }) });
    expect(send).not.toHaveBeenCalled();
    expect(readQueue()).toHaveLength(1);
  });

  it("sends each write once when several screens flush together", async () => {
    enqueue("u", "bonus", bonus("b1"));
    const send = vi.fn(async () => { await new Promise((r) => setTimeout(r, 5)); });
    const options = { executors: executors({ bonus: send }) };
    await Promise.all([flushQueue("u", options), flushQueue("u", options)]);
    expect(send).toHaveBeenCalledTimes(1);
  });

  it("cancels a bonus that was not sent yet", () => {
    enqueue("u", "bonus", bonus("b1"));
    expect(cancelQueued("b1")).toBe(true);
    expect(cancelQueued("b1")).toBe(false);
    expect(readQueue()).toHaveLength(0);
  });
});
