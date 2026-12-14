"use client";

import { useState } from "react";
import { SidePage } from "@/components/item-history";
import { FIELD, SAVE, Tag } from "@/components/ui";
import type { Center } from "@/lib/center";
import type { Person } from "@/lib/elders";

/** 집 · 송영 주소의 안심구역 반경(m). 가족 앱에서 정하는 값, 여기서는 고정 */
const HOME_R = 150;

/**
 * 안심구역 창 (structure.md 4-4, 보기만). 어르신을 고르면 그분 안심구역 목록: 집 / 센터(자동) / 따로 넣은 송영 주소.
 * 집과 다니시는 곳은 가족 앱에서, 센터는 관리 › 센터 정보에서 바뀐다.
 */
export function ZonePage({ people, center, selectedId, onClose, onShow }: {
  /** 고를 수 있는 분 (담당자는 맡은 분만) */
  people: Person[];
  center: Center;
  selectedId: string | null;
  onClose: () => void;
  /** 「지도에서 보기」: 그분을 지도에서 고른다 */
  onShow: (id: string) => void;
}) {
  const [id, setId] = useState(people.some((p) => p.id === selectedId) ? selectedId! : (people[0]?.id ?? ""));
  const p = people.find((x) => x.id === id);
  const zones = p
    ? [
        { name: p.homeName ?? "집", kind: "집", addr: p.address, r: HOME_R },
        { name: center.name, kind: "센터 · 자동", addr: center.addr, r: center.radius },
        ...(p.ride ? [{ name: p.ride.name, kind: "그 외", addr: p.ride.addr, r: HOME_R }] : []),
      ]
    : [];
  return (
    <SidePage title="안심구역" sub="보기만" onClose={onClose}>
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 py-4">
        <label className="flex items-center gap-2">
          <span className="w-16 text-[14px] text-ink-3">어르신</span>
          <select value={id} onChange={(e) => setId(e.target.value)} className={`${FIELD} min-w-0 flex-1`}>
            {people.map((x) => (
              <option key={x.id} value={x.id}>
                {x.name} {x.age}세
              </option>
            ))}
          </select>
        </label>
        {p ? (
          <ul className="flex flex-col">
            {zones.map((z) => (
              <li key={z.kind} className="flex items-start gap-3 border-t border-line/70 py-3 first:border-t-0">
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1.5 text-[15px] font-semibold">
                    <span className="truncate">{z.name}</span>
                    <Tag>{z.kind}</Tag>
                  </p>
                  <p className="text-[13px] text-ink-2">{z.addr}</p>
                </div>
                <span className="shrink-0 text-[14px] text-ink-3 tabular-nums">반경 {z.r}m</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="py-6 text-center text-[14px] text-ink-3">센터장이 배정하면 보여요</p>
        )}
        <ul className="mt-auto flex flex-col gap-1 border-t border-line/70 pt-4 text-[13px] text-ink-3">
          <li>집과 다니시는 곳은 가족 방장이 가족 앱에서 바꿔요.</li>
          <li>센터 안심구역은 관리 › 센터 정보의 위치 · 반경을 따라요.</li>
          <li>벗어나시면 가족 대표에게 알림이 가고 센터 확인할 일에 올라와요.</li>
        </ul>
      </div>
      {p ? (
        <footer className="flex justify-end px-5 py-4">
          <button type="button" onClick={() => onShow(p.id)} className={SAVE}>
            지도에서 보기
          </button>
        </footer>
      ) : null}
    </SidePage>
  );
}
